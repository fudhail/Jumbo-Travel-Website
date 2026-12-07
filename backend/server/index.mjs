import { randomUUID } from "node:crypto";
import { existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { films } from "../../src/data/films.ts";
import { createAuth, hashPassword } from "./auth.mjs";
import { getConfig } from "./config.mjs";
import { cleanDraft, entryId, requireOrder, requireRevision, seedContent } from "./content.mjs";
import { HttpError, json, readJson, requestPath, requireOrigin } from "./http.mjs";
import { saveMedia, serveMedia } from "./media.mjs";
import { serveStatic } from "./static.mjs";
import { openStore } from "./store.mjs";

const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' https://www.instagram.com https://platform.instagram.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: https:",
  "media-src 'self' https: blob:",
  "connect-src 'self' https:",
  "frame-src https://www.instagram.com",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self' mailto:",
].join("; ");

function allowMethod(response, method, supported) {
  if (supported.includes(method)) return;
  response.setHeader("Allow", supported.join(", "));
  throw new HttpError(405, "This request method is not allowed.");
}

function validatePublication(kind, entry, mediaDir) {
  const { id, ...fields } = entry;
  const draft = cleanDraft(kind, fields, id, true);
  const assets = kind === "packages" ? [draft.image] : [draft.poster, draft.src];
  for (const url of assets) {
    if (url?.startsWith("/media/") && !existsSync(join(mediaDir, url.slice(7)))) {
      throw new HttpError(400, "An uploaded media file is missing. Upload it again before publishing.");
    }
  }
}

async function admin(request, response, path, auth, store, config) {
  const { method } = request;
  if (method !== "GET" && method !== "HEAD") requireOrigin(request, config.allowedOrigins);
  if (path === "/api/admin/session") {
    allowMethod(response, method, ["GET"]);
    return json(response, 200, { authenticated: auth.authenticated(request) });
  }
  if (path === "/api/admin/login" || path === "/api/admin/logout") {
    allowMethod(response, method, ["POST"]);
    const body = await readJson(request);
    if (path.endsWith("/login")) await auth.login(request, response, body.password);
    else auth.logout(request, response);
    return json(response, 200, { ok: true });
  }

  auth.requireSession(request);
  if (path === "/api/admin/content") {
    allowMethod(response, method, ["GET"]);
    return json(response, 200, store.listAdmin());
  }
  if (path === "/api/admin/media") {
    allowMethod(response, method, ["POST"]);
    return json(response, 200, { url: await saveMedia(request, config.mediaDir) });
  }

  const route = /^\/api\/admin\/(packages|videos)(?:\/([^/]+)(?:\/(publish|unpublish))?)?$/.exec(path);
  if (!route) throw new HttpError(404, "API route was not found.");
  const [, kind, id, action] = route;
  if (!id) {
    allowMethod(response, method, ["POST"]);
    const { draft } = await readJson(request);
    const newId = randomUUID();
    store.create(kind, newId, cleanDraft(kind, draft, newId));
    return json(response, 200, { ok: true, id: newId });
  }
  if (id === "order" && !action) {
    allowMethod(response, method, ["PUT"]);
    const { ids, expectedIds } = await readJson(request);
    store.reorder(kind, requireOrder(ids), expectedIds === undefined ? undefined : requireOrder(expectedIds));
    return json(response, 200, { ok: true });
  }
  if (!entryId.test(id)) throw new HttpError(404, "Content item was not found.");

  allowMethod(response, method, action ? ["POST"] : ["PUT", "DELETE"]);
  const body = await readJson(request);
  const revision = requireRevision(body.revision);
  if (action === "publish") store.publish(kind, id, revision, (entry) => validatePublication(kind, entry, config.mediaDir));
  else if (action === "unpublish") store.unpublish(kind, id, revision);
  else if (method === "DELETE") store.remove(kind, id, revision);
  else store.save(kind, id, cleanDraft(kind, body.draft, id), revision);
  return json(response, 200, { ok: true });
}

export function createApplication(options = {}) {
  const config = getConfig({ ...options, requireProductionOrigin: true });
  if (config.production) {
    const entryPages = ["index.html", "backend/index.html"];
    const hasBuild = entryPages.every((file) => {
      const entry = statSync(join(config.distDir, file), { throwIfNoEntry: false });
      return entry?.isFile() && entry.size > 0;
    });
    if (!hasBuild) {
      throw new Error("Run npm run build before starting in production. Both public and staff entry pages are required.");
    }
  }
  const store = openStore(config.dbPath);
  let auth;
  try {
    auth = createAuth(store, config.passwordHash, { requirePassword: config.production });
    seedContent(store);
  } catch (error) {
    store.close();
    throw error;
  }

  const server = createServer(async (request, response) => {
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    if (config.production) {
      response.setHeader("Content-Security-Policy", contentSecurityPolicy);
      response.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
      response.setHeader("Strict-Transport-Security", "max-age=31536000");
      response.setHeader("X-Frame-Options", "DENY");
    }
    try {
      const path = requestPath(request);
      if (path === "/backend" || path.startsWith("/backend/") || path === "/api" || path.startsWith("/api/")) {
        response.setHeader("X-Robots-Tag", "noindex");
      }
      if (path === "/api/content") {
        allowMethod(response, request.method, ["GET"]);
        return json(response, 200, store.listPublic());
      }
      if (path.startsWith("/api/admin/")) return await admin(request, response, path, auth, store, config);
      if (path === "/api" || path.startsWith("/api/")) throw new HttpError(404, "API route was not found.");
      allowMethod(response, request.method, ["GET", "HEAD"]);
      if (path.startsWith("/media/")) {
        const bundled = films.some(film => path === film.src || path === film.poster);
        return await serveMedia(request, response, path.slice(7), bundled ? join(config.distDir, "media") : config.mediaDir);
      }
      await serveStatic(request, response, path, config.distDir);
    } catch (error) {
      if (response.destroyed) return;
      if (response.headersSent) {
        response.destroy();
        return;
      }
      request.resume();
      if (error instanceof HttpError) {
        json(response, error.status, { error: error.message });
      } else {
        console.error(error);
        json(response, 500, { error: "The server could not complete the request." });
      }
    }
  });

  let closing;
  return {
    server,
    config,
    close() {
      closing ??= new Promise((done) => {
        if (server.listening) server.close(done);
        else done();
      }).finally(() => store.close());
      return closing;
    },
  };
}

export async function start(options) {
  if (process.env.ADMIN_PASSWORD) {
    if (process.env.ADMIN_PASSWORD_HASH) throw new Error("Set only ADMIN_PASSWORD or ADMIN_PASSWORD_HASH, not both.");
    process.env.ADMIN_PASSWORD_HASH = await hashPassword(process.env.ADMIN_PASSWORD);
    delete process.env.ADMIN_PASSWORD;
  }
  const application = createApplication(options);
  const { server, config } = application;
  try {
    await new Promise((done, reject) => {
      server.once("error", reject);
      server.listen(config.port, config.host, () => {
        server.off("error", reject);
        done();
      });
    });
  } catch (error) {
    await application.close();
    throw error;
  }
  console.log(`Jumbo content server listening on ${config.host}:${server.address().port}`);
  return application;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await start();
}
