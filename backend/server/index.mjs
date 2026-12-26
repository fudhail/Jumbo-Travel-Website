import { randomUUID } from "node:crypto";
import { existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { films } from "../../src/data/films.ts";
import { createAuth, hashPassword } from "./auth.mjs";
import { getConfig } from "./config.mjs";
import { cleanCategories, cleanCategoryImages, cleanDraft, defaultCategories, entryId, requireOrder, requireRevision, seedContent } from "./content.mjs";
import { cleanDestination, seedDestinations } from "./destinations.mjs";
import { cleanEnquiry, cleanEnquiryUpdate, createEnquiryRateLimiter, enquiryId, enquiryQuery, enquiryRetryAfter } from "./enquiries.mjs";
import { createEnquiryDelivery, checkGoogleIntegration } from "./enquiry-delivery.mjs";
import { HttpError, json, readJson, requestPath, requireOrigin } from "./http.mjs";
import { cleanIntegrationSettings, getEffectiveIntegrationSettings, publicIntegrationSettings } from "./integration-settings.mjs";
import { createInstagramReelsLoader, checkMetaInstagramToken, refreshMetaInstagramToken } from "./instagram.mjs";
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
const enquiryBodyLimit = 8 * 1024;

function allowMethod(response, method, supported) {
  if (supported.includes(method)) return;
  response.setHeader("Allow", supported.join(", "));
  throw new HttpError(405, "This request method is not allowed.");
}

function validatePublication(kind, entry, mediaDir, distDir) {
  const { id, ...fields } = entry;
  const draft = kind === "destinations" ? cleanDestination(fields, id, true) : cleanDraft(kind, fields, id, true);
  const assets = kind === "videos" ? [draft.poster, draft.src] : [draft.image];
  for (const url of assets) {
    const bundled = films.some(film => url === film.src || url === film.poster);
    if (url?.startsWith("/media/") && !existsSync(join(bundled ? join(distDir, "media") : mediaDir, url.slice(7)))) {
      throw new HttpError(400, "An uploaded media file is missing. Upload it again before publishing.");
    }
  }
}

async function admin(request, response, path, auth, store, config, enquiryFetch, instagramFetch) {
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
  if (path === "/api/admin/integration-settings/check-meta") {
    allowMethod(response, method, ["POST"]);
    return json(response, 200, await checkMetaInstagramToken({ ...getEffectiveIntegrationSettings(store, config), fetchImpl: instagramFetch }));
  }
  if (path === "/api/admin/integration-settings/refresh-meta") {
    allowMethod(response, method, ["POST"]);
    const { metaAccessToken } = getEffectiveIntegrationSettings(store, config);
    if (!metaAccessToken) throw new HttpError(400, "Meta is not configured.");
    let renewed;
    try { renewed = await refreshMetaInstagramToken({ metaAccessToken, fetchImpl: instagramFetch }); }
    catch { throw new HttpError(400, "Meta token renewal failed. Check that the token is long-lived, at least 24 hours old, and unexpired."); }
    if (getEffectiveIntegrationSettings(store, config).metaAccessToken !== metaAccessToken) throw new HttpError(409, "Meta settings changed while renewing the token. Retry if needed.");
    store.setIntegrationSettings({ ...store.getIntegrationSettings(), metaAccessToken: renewed.accessToken });
    return json(response, 200, { ok: true, expiresIn: renewed.expiresIn });
  }
  if (path === "/api/admin/integration-settings/check-google") {
    allowMethod(response, method, ["POST"]);
    return json(response, 200, await checkGoogleIntegration({ ...config, ...getEffectiveIntegrationSettings(store, config) }, enquiryFetch));
  }
  if (path === "/api/admin/integration-settings") {
    allowMethod(response, method, ["GET", "PUT"]);
    if (method === "PUT") store.setIntegrationSettings(cleanIntegrationSettings(await readJson(request), store.getIntegrationSettings(), getEffectiveIntegrationSettings(store, config)));
    return json(response, 200, { settings: publicIntegrationSettings(getEffectiveIntegrationSettings(store, config)) });
  }
  if (path === "/api/admin/enquiries") {
    allowMethod(response, method, ["GET"]);
    return json(response, 200, store.listEnquiries(enquiryQuery(request.url)));
  }
  const enquiryRoute = /^\/api\/admin\/enquiries\/([^/]+)$/.exec(path);
  if (enquiryRoute) {
    allowMethod(response, method, ["PATCH"]);
    const [, id] = enquiryRoute;
    if (!enquiryId.test(id)) throw new HttpError(404, "Enquiry was not found.");
    const update = cleanEnquiryUpdate(await readJson(request));
    return json(response, 200, { enquiry: store.updateEnquiry(id.toLowerCase(), update) });
  }
  if (path === "/api/admin/content") {
    allowMethod(response, method, ["GET"]);
    return json(response, 200, store.listAdmin());
  }
  if (path === "/api/admin/video-feed-mode") {
    allowMethod(response, method, ["GET", "PUT"]);
    if (method === "GET") {
      return json(response, 200, {
        mode: store.getVideoFeedMode(),
        apiConfigured: Boolean(getEffectiveIntegrationSettings(store, config).instagapiApiKey || getEffectiveIntegrationSettings(store, config).metaAccessToken),
      });
    }
    const { mode } = await readJson(request);
    return json(response, 200, {
      mode: store.setVideoFeedMode(mode),
      apiConfigured: Boolean(getEffectiveIntegrationSettings(store, config).instagapiApiKey || getEffectiveIntegrationSettings(store, config).metaAccessToken),
    });
  }
  if (path === "/api/admin/categories") {
    allowMethod(response, method, ["GET", "PUT"]);
    if (method === "GET") {
      const categories = store.getCategories(defaultCategories);
      return json(response, 200, { categories, images: store.getCategoryImages(categories) });
    }
    const body = await readJson(request);
    const categories = cleanCategories(body.categories);
    const images = body.images === undefined
      ? cleanCategoryImages(store.getCategoryImages(categories), categories)
      : cleanCategoryImages(body.images, categories);
    store.setCategories(categories, images);
    return json(response, 200, { ok: true, categories, images });
  }
  if (path === "/api/admin/media") {
    allowMethod(response, method, ["POST"]);
    return json(response, 200, { url: await saveMedia(request, config.mediaDir) });
  }

  const route = /^\/api\/admin\/(packages|videos|destinations)(?:\/([^/]+)(?:\/(publish|unpublish))?)?$/.exec(path);
  if (!route) throw new HttpError(404, "API route was not found.");
  const [, kind, id, action] = route;
  const destination = kind === "destinations";
  if (!id) {
    allowMethod(response, method, destination ? ["GET", "POST"] : ["POST"]);
    if (method === "GET") return json(response, 200, { destinations: store.listDestinationsAdmin() });
    const { draft } = await readJson(request);
    const newId = randomUUID();
    if (destination) store.createDestination(newId, cleanDestination(draft, newId));
    else store.create(kind, newId, cleanDraft(kind, draft, newId));
    return json(response, 200, { ok: true, id: newId });
  }
  if (id === "order" && !action) {
    allowMethod(response, method, ["PUT"]);
    const { ids, expectedIds } = await readJson(request);
    const order = requireOrder(ids);
    const expected = expectedIds === undefined ? undefined : requireOrder(expectedIds);
    if (destination) store.reorderDestinations(order, expected);
    else store.reorder(kind, order, expected);
    return json(response, 200, { ok: true });
  }
  if (!entryId.test(id)) throw new HttpError(404, "Content item was not found.");

  allowMethod(response, method, action ? ["POST"] : ["PUT", "DELETE"]);
  const body = await readJson(request);
  const revision = requireRevision(body.revision);
  const validate = (entry) => validatePublication(kind, entry, config.mediaDir, config.distDir);
  if (destination) {
    if (action === "publish") store.publishDestination(id, revision, validate);
    else if (action === "unpublish") store.unpublishDestination(id, revision);
    else if (method === "DELETE") store.removeDestination(id, revision);
    else store.saveDestination(id, cleanDestination(body.draft, id), revision);
  } else if (action === "publish") store.publish(kind, id, revision, validate);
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
  let loaderKey = "";
  let loadInstagramReels;
  function instagramLoader() {
    const { instagapiApiKey, instagramUsername, metaAccessToken, metaAccountId } = getEffectiveIntegrationSettings(store, config);
    const key = JSON.stringify([instagapiApiKey, instagramUsername, metaAccessToken, metaAccountId]);
    if (key !== loaderKey) { loaderKey = key; loadInstagramReels = createInstagramReelsLoader({ apiKey: instagapiApiKey, username: instagramUsername, metaAccessToken, metaAccountId, fetchImpl: options.instagramFetch ?? fetch }); }
    return loadInstagramReels;
  }
  const acceptEnquiry = createEnquiryRateLimiter();
  let auth;
  try {
    auth = createAuth(store, config.passwordHash, { requirePassword: config.production });
    seedContent(store);
    seedDestinations(store);
  } catch (error) {
    store.close();
    throw error;
  }

  const delivery = createEnquiryDelivery(store, () => ({ ...config, ...getEffectiveIntegrationSettings(store, config) }), options.enquiryFetch);
  const server = createServer(async (request, response) => {
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    if (config.production) {
      response.setHeader("Content-Security-Policy", contentSecurityPolicy);
      response.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
      response.setHeader("Strict-Transport-Security", "max-age=31536000");
      response.setHeader("X-Frame-Options", "DENY");
    }
    let path;
    try {
      path = requestPath(request);
      if (path === "/staff" || path.startsWith("/staff/") || path === "/backend" || path.startsWith("/backend/") || path === "/api" || path.startsWith("/api/")) {
        response.setHeader("X-Robots-Tag", "noindex");
      }
      if (path === "/api/content") {
        allowMethod(response, request.method, ["GET"]);
        return json(response, 200, store.listPublic());
      }
      if (path === "/api/instagram/reels") {
        allowMethod(response, request.method, ["GET"]);
        const mode = store.getVideoFeedMode();
        if (mode === "upload") return json(response, 200, { mode, reels: [] });
        if (!getEffectiveIntegrationSettings(store, config).instagapiApiKey && !getEffectiveIntegrationSettings(store, config).metaAccessToken) {
          return json(response, 503, { error: "The Instagram API key is not configured.", mode });
        }
        try {
          return json(response, 200, { mode, reels: await instagramLoader()() });
        } catch (error) {
          if (!error?.suppressLog) {
            console.error("Could not load Instagram reels.", error);
            if (error instanceof Error) error.suppressLog = true;
          }
          if (Number.isFinite(error?.retryAfterSeconds)) response.setHeader("Retry-After", String(error.retryAfterSeconds));
          return json(response, 503, { error: "Latest Instagram reels are temporarily unavailable.", mode });
        }
      }
      if (path === "/api/categories") {
        allowMethod(response, request.method, ["GET"]);
        const categories = store.getCategories(defaultCategories);
        return json(response, 200, { categories, images: store.getCategoryImages(categories) });
      }
      if (path === "/api/enquiries") {
        allowMethod(response, request.method, ["POST"]);
        requireOrigin(request, config.allowedOrigins);
        const enquiry = cleanEnquiry(await readJson(request, enquiryBodyLimit));
        const { created, id, reference } = store.submitEnquiry(enquiry, () => {
          acceptEnquiry(request.socket.remoteAddress, enquiry.email);
        });
        delivery.flush();
        return json(response, created ? 201 : 200, { id, reference });
      }
      if (path.startsWith("/api/admin/")) return await admin(request, response, path, auth, store, config, options.enquiryFetch, options.instagramFetch);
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
        if (error.status === 429 && path === "/api/enquiries") {
          response.setHeader("Retry-After", enquiryRetryAfter);
        }
        json(response, error.status, { error: error.message });
      } else if (["ENOSPC", "EDQUOT"].includes(error.code)) {
        json(response, 507, { error: "Server storage is full. Ask your administrator to free space or expand the storage disk, then retry." });
      } else if (["EACCES", "EROFS"].includes(error.code)) {
        json(response, 503, { error: "Server storage is not writable. Ask your administrator to check DATA_DIR and the storage disk, then retry." });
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
      }).finally(async () => { await delivery.close(); store.close(); });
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
