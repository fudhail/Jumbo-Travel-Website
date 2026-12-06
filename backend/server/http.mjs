export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function json(response, status, value) {
  const body = JSON.stringify(value);
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store",
  });
  response.end(body);
}

export function requireObject(value) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new HttpError(400, "Expected a JSON object.");
  }
  return value;
}

export function checkBodyLength(request, limit) {
  if (Number(request.headers["content-length"]) > limit) {
    throw new HttpError(413, "The request body is too large.");
  }
}

export async function readJson(request) {
  const contentType = request.headers["content-type"]?.split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json") {
    throw new HttpError(415, "Use application/json for this request.");
  }

  const limit = 128 * 1024;
  checkBodyLength(request, limit);
  const chunks = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > limit) throw new HttpError(413, "The request body is too large.");
    chunks.push(chunk);
  }

  let parsed;
  try {
    parsed = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new HttpError(400, "The request body must contain valid JSON.");
  }
  return requireObject(parsed);
}

export function requireOrigin(request, allowedOrigins) {
  if (!allowedOrigins.has(request.headers.origin)) {
    throw new HttpError(403, "The request origin is not allowed.");
  }
}

export function requestPath(request) {
  const target = request.url?.split("?")[0] ?? "";
  let path;
  try {
    path = decodeURIComponent(target);
  } catch {
    throw new HttpError(400, "Invalid request path.");
  }
  if (!path.startsWith("/") || path.startsWith("//") || /[\\:\x00-\x1f\x7f]/.test(path)
      || path.split("/").some((segment) => segment === "." || segment === ".." || /[. ]$/.test(segment))) {
    throw new HttpError(400, "Invalid request path.");
  }
  return path;
}
