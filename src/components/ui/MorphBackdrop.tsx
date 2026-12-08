import { useEffect, useRef, useState } from "react";
import "../../styles/morph.css";

export interface MorphSlide {
  readonly id: string;
  readonly image: string;
  readonly alt?: string;
  readonly position?: readonly [number, number];
}

const VERTEX_SHADER = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  v_uv.y = 1.0 - v_uv.y;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
precision mediump float;
varying vec2 v_uv;
uniform sampler2D u_from;
uniform sampler2D u_to;
uniform vec2 u_res;
uniform vec2 u_fromSize;
uniform vec2 u_toSize;
uniform vec2 u_fromPos;
uniform vec2 u_toPos;
uniform float u_progress;

vec2 coverUv(vec2 uv, vec2 canvasSize, vec2 texSize, vec2 align) {
  float canvasRatio = canvasSize.x / max(1.0, canvasSize.y);
  float texRatio = texSize.x / max(1.0, texSize.y);
  vec2 scale = canvasRatio > texRatio
    ? vec2(1.0, texRatio / canvasRatio)
    : vec2(canvasRatio / texRatio, 1.0);
  return (uv - align) * scale + align;
}

void main() {
  float p = clamp(u_progress, 0.0, 1.0);
  float wave = sin(p * 3.14159265);
  float ripple = sin(v_uv.y * 9.0 + p * 5.0) * cos(v_uv.x * 7.0 - p * 4.0);
  vec2 disp = vec2(ripple * 0.022, cos(v_uv.x * 8.0 + p * 4.5) * 0.016) * wave;

  vec2 uvA = coverUv(v_uv + disp * p, u_res, u_fromSize, u_fromPos);
  vec2 uvB = coverUv((v_uv - 0.5) * mix(1.045, 1.0, p) + 0.5 - disp * (1.0 - p), u_res, u_toSize, u_toPos);

  vec4 colA = texture2D(u_from, clamp(uvA, 0.002, 0.998));
  vec4 colB = texture2D(u_to, clamp(uvB, 0.002, 0.998));
  float mask = smoothstep(0.0, 1.0, clamp((p * 1.25 - 0.125) + ripple * 0.08 * wave, 0.0, 1.0));
  gl_FragColor = mix(colA, colB, mask);
}
`;

interface LoadedTexture {
  texture: WebGLTexture;
  width: number;
  height: number;
}

interface GlState {
  gl: WebGLRenderingContext;
  program: WebGLProgram;
  uniforms: Record<string, WebGLUniformLocation | null>;
  textures: Map<string, LoadedTexture>;
  fromIndex: number;
  toIndex: number;
  progress: number;
  startTime: number;
  rafId: number;
}

function compileShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgram(gl: WebGLRenderingContext) {
  const vert = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const frag = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  if (!vert || !frag) {
    if (vert) gl.deleteShader(vert);
    if (frag) gl.deleteShader(frag);
    return null;
  }
  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vert);
  gl.attachShader(program, frag);
  gl.linkProgram(program);
  gl.deleteShader(vert);
  gl.deleteShader(frag);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

/** Draws one shader morph frame between two cover-cropped textures. */
function drawTransition(state: GlState, canvas: HTMLCanvasElement, slides: readonly MorphSlide[]) {
  const fromSlide = slides[state.fromIndex];
  const toSlide = slides[state.toIndex];
  if (!fromSlide || !toSlide) return false;

  const fromTex = state.textures.get(fromSlide.image);
  const toTex = state.textures.get(toSlide.image);
  if (!fromTex || !toTex) return false;

  const { gl, program, uniforms } = state;
  gl.useProgram(program);

  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, fromTex.texture);
  gl.uniform1i(uniforms.u_from, 0);

  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, toTex.texture);
  gl.uniform1i(uniforms.u_to, 1);

  gl.uniform2f(uniforms.u_res, canvas.width, canvas.height);
  gl.uniform2f(uniforms.u_fromSize, fromTex.width, fromTex.height);
  gl.uniform2f(uniforms.u_toSize, toTex.width, toTex.height);

  const fromPos = fromSlide.position ?? [0.5, 0.45];
  const toPos = toSlide.position ?? [0.5, 0.45];
  gl.uniform2f(uniforms.u_fromPos, fromPos[0], fromPos[1]);
  gl.uniform2f(uniforms.u_toPos, toPos[0], toPos[1]);
  gl.uniform1f(uniforms.u_progress, state.progress);

  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  return true;
}

export function MorphBackdrop({
  slides,
  activeIndex,
  className = "",
}: {
  slides: readonly MorphSlide[];
  activeIndex: number;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [glReady, setGlReady] = useState(false);
  const glStateRef = useRef<GlState | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "high-performance" });
    if (!gl) return;
    const program = createProgram(gl);
    if (!program) return;

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    gl.useProgram(program);
    const posLoc = gl.getAttribLocation(program, "a_pos");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uniforms = {
      u_from: gl.getUniformLocation(program, "u_from"),
      u_to: gl.getUniformLocation(program, "u_to"),
      u_res: gl.getUniformLocation(program, "u_res"),
      u_fromSize: gl.getUniformLocation(program, "u_fromSize"),
      u_toSize: gl.getUniformLocation(program, "u_toSize"),
      u_fromPos: gl.getUniformLocation(program, "u_fromPos"),
      u_toPos: gl.getUniformLocation(program, "u_toPos"),
      u_progress: gl.getUniformLocation(program, "u_progress"),
    };

    const textures = new Map<string, LoadedTexture>();
    let disposed = false;

    const state: GlState = {
      gl,
      program,
      uniforms,
      textures,
      fromIndex: activeIndex,
      toIndex: activeIndex,
      progress: 1,
      startTime: 0,
      rafId: 0,
    };
    glStateRef.current = state;

    const syncRender = () => {
      if (drawTransition(state, canvas, slides)) setGlReady(true);
    };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.round(parent.clientWidth * dpr));
      const height = Math.max(1, Math.round(parent.clientHeight * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
        syncRender();
      }
    };

    const loadTexture = (url: string) => {
      if (textures.has(url)) return;
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.onload = () => {
        if (disposed) return;
        const texture = gl.createTexture();
        if (!texture) return;
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        try {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        } catch {
          gl.deleteTexture(texture);
          return;
        }
        textures.set(url, {
          texture,
          width: image.naturalWidth || 1600,
          height: image.naturalHeight || 900,
        });
        syncRender();
      };
      image.src = url;
    };

    for (const slide of slides) loadTexture(slide.image);

    resize();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    if (observer && canvas.parentElement) observer.observe(canvas.parentElement);

    return () => {
      disposed = true;
      glStateRef.current = null;
      if (state.rafId) cancelAnimationFrame(state.rafId);
      observer?.disconnect();
      for (const item of textures.values()) gl.deleteTexture(item.texture);
      textures.clear();
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      setGlReady(false);
    };
  }, [slides]);

  useEffect(() => {
    const state = glStateRef.current;
    const canvas = canvasRef.current;
    if (!state || !canvas) return;
    if (activeIndex === state.toIndex) return;

    const fromSlide = slides[state.toIndex];
    const toSlide = slides[activeIndex];
    if (!fromSlide || !toSlide) return;

    state.fromIndex = state.toIndex;
    state.toIndex = activeIndex;

    if (!state.textures.has(fromSlide.image) || !state.textures.has(toSlide.image)) {
      state.progress = 1;
      return;
    }

    if (state.rafId) cancelAnimationFrame(state.rafId);
    state.progress = 0;
    state.startTime = performance.now();
    const duration = 1050;

    const tick = (now: number) => {
      if (glStateRef.current !== state) return;
      const raw = Math.min(1, (now - state.startTime) / duration);
      state.progress = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
      drawTransition(state, canvas, slides);
      state.rafId = raw < 1 ? requestAnimationFrame(tick) : 0;
    };

    state.rafId = requestAnimationFrame(tick);
  }, [activeIndex, slides]);

  return (
    <div className={`morph-backdrop ${className}`} aria-hidden="true">
      {slides.map((slide, index) => {
        const pos = slide.position ?? [0.5, 0.45];
        return (
          <img
            key={slide.id}
            className={`morph-backdrop__img${index === activeIndex ? " is-active" : ""}`}
            style={{ objectPosition: `${pos[0] * 100}% ${pos[1] * 100}%` }}
            src={slide.image}
            alt=""
            fetchPriority={index === 0 ? "high" : "low"}
          />
        );
      })}
      <canvas
        ref={canvasRef}
        className={`morph-backdrop__canvas${glReady ? " is-ready" : ""}`}
      />
    </div>
  );
}
