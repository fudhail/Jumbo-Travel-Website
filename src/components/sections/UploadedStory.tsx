import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import type { TravelFilm } from "../../types/travel";
import "../../styles/story-player.css";

function clock(seconds: number) {
  const value = Number.isFinite(seconds) ? Math.floor(seconds) : 0;
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, "0")}`;
}

export function UploadedStory({ film }: { film: TravelFilm }) {
  const player = useRef<HTMLVideoElement>(null);
  const manualPause = useRef(false);
  const seeking = useRef(false);
  const [controls, setControls] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [time, setTime] = useState({ current: 0, duration: 0 });

  useEffect(() => {
    const video = player.current;
    if (!video || typeof IntersectionObserver === "undefined") return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    const sync = () => {
      if (visible && !motion.matches && !manualPause.current && !document.hidden) void video.play().catch(() => {});
      else video.pause();
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= .35;
      sync();
    }, { threshold: [0, .35] });
    observer.observe(video);
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect(); motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync); video.pause();
    };
  }, [film.src]);

  function updateTime() {
    const video = player.current;
    if (video) {
      setTime((current) => ({
        current: seeking.current ? current.current : video.currentTime,
        duration: Number.isFinite(video.duration) ? video.duration : 0,
      }));
    }
  }

  function finishSeeking() {
    if (!seeking.current) return;
    seeking.current = false;
    updateTime();
  }

  function togglePlay() {
    const video = player.current;
    if (!video) return;
    manualPause.current = !video.paused;
    if (video.paused) void video.play().catch(() => {});
    else video.pause();
  }

  function seek(event: ChangeEvent<HTMLInputElement>) {
    const video = player.current;
    if (!video || !time.duration) return;
    const current = Number(event.currentTarget.value);
    seeking.current = true;
    video.currentTime = current;
    setTime((previous) => ({ ...previous, current }));
  }

  function toggleControls() {
    setControls(value => !value);
  }

  const progress = time.duration ? Math.min(time.current / time.duration, 1) * 100 : 0;
  const progressTrack = `linear-gradient(to right, #fff 0%, #fff ${progress}%, rgb(255 255 255 / .32) ${progress}%, rgb(255 255 255 / .32) 100%) center / 100% 4px no-repeat`;

  return <div className="story-player" data-controls={controls}
    onPointerEnter={event => { if (event.pointerType === "mouse") setControls(true); }}
    onPointerLeave={event => {
      if (event.pointerType === "mouse" && !event.currentTarget.contains(document.activeElement)) setControls(false);
    }}
    onFocusCapture={() => setControls(true)}
    onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setControls(false); }}>
    <video ref={player} controls={false} muted loop playsInline preload="metadata"
      onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
      onTimeUpdate={updateTime} onLoadedMetadata={updateTime} onDurationChange={updateTime}
      onSeeked={updateTime}
      crossOrigin={film.captions ? "anonymous" : undefined} poster={film.poster || undefined} aria-label={film.title}>
      {film.captions && <track kind="captions" src={film.captions} srcLang="en" label="English" default />}
      <source src={film.src} type="video/mp4" />
      Your browser does not support video playback.
    </video>
    <button type="button" className="story-reveal" tabIndex={controls ? -1 : 0}
      aria-label={`${controls ? "Hide" : "Show"} playback controls for ${film.title}`} onClick={toggleControls} />
    <div className="story-playback" aria-label={`${film.title} playback controls`}>
      <button type="button" aria-label={`${playing ? "Pause" : "Play"} ${film.title}`} onClick={togglePlay}>
        {playing ? "Pause" : "Play"}
      </button>
      <button type="button" aria-label={`${muted ? "Unmute" : "Mute"} ${film.title}`} onClick={() => {
        const video = player.current;
        if (!video) return;
        video.muted = !video.muted;
        setMuted(video.muted);
      }}>{muted ? "Unmute" : "Mute"}</button>
      <span className="story-clock" aria-label="Current playback time">{clock(time.current)}</span>
    </div>
    <label className="story-seek-label" style={{ background: progressTrack }}>
      <span className="sr-only">Seek in {film.title}</span>
      <input type="range" min={0} max={time.duration || 0} step="0.1" value={Math.min(time.current, time.duration || 0)}
        aria-label={`Seek in ${film.title}`} aria-valuetext={`${clock(time.current)} of ${clock(time.duration)}`}
        onChange={seek} onPointerDown={() => { seeking.current = true; }}
        onPointerUp={finishSeeking} onPointerCancel={finishSeeking}
        onKeyDown={() => { seeking.current = true; }} onKeyUp={finishSeeking}
        onBlur={finishSeeking} disabled={!time.duration} />
    </label>
    <span className="story-duration" aria-label={`Video duration ${clock(time.duration)}`}>{clock(time.duration)}</span>
  </div>;
}
