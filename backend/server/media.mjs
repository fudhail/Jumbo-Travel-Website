import { randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, open, rename, rm, stat } from "node:fs/promises";
import { join } from "node:path";
import { pipeline } from "node:stream/promises";
import { checkBodyLength, HttpError } from "./http.mjs";
import { mediaName } from "./content.mjs";

const megabyte = 1024 * 1024;
const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const jpgHeader = Buffer.from([0xff, 0xd8, 0xff]);
const format = {
  "image/jpeg": { extension: "jpg", limit: 10 * megabyte, matches: (bytes) => bytes.subarray(0, 3).equals(jpgHeader) },
  "image/png": { extension: "png", limit: 10 * megabyte, matches: (bytes) => bytes.subarray(0, 8).equals(pngHeader) },
  "image/webp": {
    extension: "webp",
    limit: 10 * megabyte,
    matches: (bytes) => bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP",
  },
  "video/mp4": {
    extension: "mp4",
    limit: 100 * megabyte,
    matches: (bytes) => bytes.length >= 16 && bytes.readUInt32BE(0) >= 16
      && bytes.toString("ascii", 4, 8) === "ftyp"
      && /^(?:iso[m2-9]|mp4[12]|avc1|dash|M4V |MSNV|cmf[cs])$/.test(bytes.toString("ascii", 8, 12)),
  },
};
const typesByExtension = new Map(Object.entries(format).map(([type, { extension }]) => [extension, type]));

export async function saveMedia(request, mediaDir) {
  const type = request.headers["content-type"]?.split(";")[0].trim().toLowerCase();
  const file = Object.hasOwn(format, type) ? format[type] : undefined;
  if (!file) throw new HttpError(415, "Upload a JPG, PNG, WebP, or MP4 file.");
  checkBodyLength(request, file.limit);

  await mkdir(mediaDir, { recursive: true, mode: 0o700 });
  const name = `${randomUUID()}.${file.extension}`;
  const temporary = join(mediaDir, `.${name}.upload`);
  const handle = await open(temporary, "wx", 0o600);
  let moved = false;
  try {
    let size = 0;
    let verified = false;
    let prefix = Buffer.alloc(0);
    try {
      for await (const chunk of request.iterator({ destroyOnReturn: false })) {
        size += chunk.length;
        if (size > file.limit) throw new HttpError(413, "The uploaded file is too large.");
        if (!verified) {
          prefix = Buffer.concat([prefix, chunk.subarray(0, 16 - prefix.length)]);
          if (prefix.length === 16) {
            if (!file.matches(prefix)) throw new HttpError(415, "The file contents do not match its media type.");
            verified = true;
          }
        }
        await handle.writeFile(chunk);
      }
      if (!file.matches(prefix) || (file.extension === "mp4" && prefix.readUInt32BE(0) > size)) {
        throw new HttpError(415, "The file contents do not match its media type.");
      }
    } finally {
      await handle.close();
    }
    await rename(temporary, join(mediaDir, name));
    moved = true;
    return `/media/${name}`;
  } finally {
    if (!moved) await rm(temporary, { force: true });
  }
}

function readRange(value, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(value);
  if (!match || (!match[1] && !match[2]) || !size) return null;
  const first = match[1] ? Number(match[1]) : undefined;
  const last = match[2] ? Number(match[2]) : undefined;
  if ((first !== undefined && !Number.isSafeInteger(first)) || (last !== undefined && !Number.isSafeInteger(last))) {
    return null;
  }
  if (first === undefined) return last ? { start: Math.max(0, size - last), end: size - 1 } : null;
  if (first >= size || (last !== undefined && last < first)) return null;
  return { start: first, end: Math.min(last ?? size - 1, size - 1) };
}

export async function serveMedia(request, response, name, mediaDir) {
  if (!mediaName.test(name)) throw new HttpError(404, "Media was not found.");
  const path = join(mediaDir, name);
  const info = await stat(path).catch((error) => {
    if (error.code !== "ENOENT") throw error;
  });
  if (!info?.isFile()) throw new HttpError(404, "Media was not found.");

  const contentType = typesByExtension.get(name.split(".").at(-1));
  const headers = {
    "Content-Type": contentType,
    "Content-Length": info.size,
    "Cache-Control": "public, max-age=31536000, immutable",
  };
  let range;
  if (contentType === "video/mp4") {
    headers["Accept-Ranges"] = "bytes";
    if (request.headers.range) {
      range = readRange(request.headers.range, info.size);
      if (!range) {
        response.writeHead(416, { "Accept-Ranges": "bytes", "Content-Range": `bytes */${info.size}` });
        response.end();
        return;
      }
      headers["Content-Range"] = `bytes ${range.start}-${range.end}/${info.size}`;
      headers["Content-Length"] = range.end - range.start + 1;
    }
  }

  response.writeHead(range ? 206 : 200, headers);
  if (request.method === "HEAD") response.end();
  else await pipeline(createReadStream(path, range), response);
}
