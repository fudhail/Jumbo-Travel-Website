import { createReadStream } from "node:fs";
import { realpath, stat } from "node:fs/promises";
import { extname, isAbsolute, relative, resolve, sep } from "node:path";
import { pipeline } from "node:stream/promises";
import { experiences, experienceSlug } from "../../src/data/experiences.ts";
import { HttpError } from "./http.mjs";

const types = new Map(Object.entries({
  ".avif": "image/avif",
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".mp4": "video/mp4",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".vtt": "text/vtt; charset=utf-8",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
}));

function inside(root, file) {
  const path = relative(root, file);
  return Boolean(path) && path !== ".." && !path.startsWith(`..${sep}`) && !isAbsolute(path);
}

export async function serveStatic(request, response, path, distDir) {
  const search = request.url.includes("?") ? request.url.slice(request.url.indexOf("?")) : "";
  if (["/backend", "/backend/", "/backend/index.html", "/staff/", "/staff/index.html"].includes(path)) {
    response.writeHead(308, { Location: `/staff${search}` });
    response.end();
    return;
  }
  const legacyDesignPath = /^\/design-[1-5]\/?$/.test(path);
  if (legacyDesignPath || path === "/") {
    const parameters = new URLSearchParams(search);
    if (legacyDesignPath || parameters.has("design")) {
      parameters.delete("design");
      const query = parameters.toString();
      response.writeHead(308, { Location: query ? `/?${query}` : "/" });
      response.end();
      return;
    }
  }

  let file = path.slice(1);
  if (path === "/" || path === "/about" || experiences.some(item => path === `/holidays/${experienceSlug(item.category)}`)) file = "index.html";
  if (path === "/staff") file = "backend/index.html";
  if (file.split("/").some((segment) => segment.startsWith("."))) throw new HttpError(404, "Page was not found.");

  let target;
  let info;
  try {
    const root = await realpath(distDir);
    const candidate = resolve(root, file);
    if (!inside(root, candidate)) throw new HttpError(404, "Page was not found.");
    target = await realpath(candidate);
    if (!inside(root, target)) throw new HttpError(404, "Page was not found.");
    info = await stat(target);
  } catch (error) {
    if (!["ENOENT", "ENOTDIR"].includes(error.code)) throw error;
  }
  if (!info?.isFile()) throw new HttpError(404, "Page was not found.");
  const contentType = types.get(extname(target).toLowerCase());
  if (!contentType) throw new HttpError(404, "Page was not found.");

  const isAdmin = file.startsWith("backend/");
  if (isAdmin) response.setHeader("X-Frame-Options", "DENY");
  response.writeHead(200, {
    "Content-Type": contentType,
    "Content-Length": info.size,
    "Cache-Control": file.startsWith("assets/") ? "public, max-age=31536000, immutable" : "no-cache",
  });
  if (request.method === "HEAD") response.end();
  else await pipeline(createReadStream(target), response);
}
