import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { request as httpRequest } from "node:http";
import { once } from "node:events";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { seedPackages } from "../../src/data/packages.ts";
import { parsePublishedContent } from "../../src/services/packages.ts";
import { setAdminPassword } from "../server/auth.mjs";
import { createApplication } from "../server/index.mjs";

const origin = "http://localhost:5173";
const password = randomBytes(24).toString("base64url");
const bodyHeaders = { Origin: origin, "Content-Type": "application/json" };

async function fixture(context, options = {}) {
  const dataDir = await mkdtemp(join(tmpdir(), "jumbo-api-"));
  const config = { dataDir, distDir: join(dataDir, "dist"), ...options };
  let app;
  let base;
  context.after(async () => {
    await app?.close();
    await rm(dataDir, { recursive: true, force: true });
  });
  await setAdminPassword(password, config);

  async function reopen() {
    await app?.close();
    app = createApplication(config);
    const listening = once(app.server, "listening");
    app.server.listen(0, "127.0.0.1");
    await listening;
    base = `http://127.0.0.1:${app.server.address().port}`;
  }
  await reopen();

  const fetchPath = (path, init) => fetch(`${base}${path}`, init);
  async function api(path, { status = 200, method = "GET", body, cookie, headers } = {}) {
    const response = await fetchPath(path, {
      method,
      body: body === undefined ? undefined : JSON.stringify(body),
      headers: {
        ...(body === undefined ? {} : bodyHeaders),
        ...(cookie ? { Cookie: cookie } : {}),
        ...headers,
      },
    });
    const value = await response.json();
    assert.equal(response.status, status, `${method} ${path}: ${JSON.stringify(value)}`);
    if (status >= 400) assert.equal(typeof value.error, "string");
    return { value, response };
  }
  async function login(headers) {
    const { response } = await api("/api/admin/login", { method: "POST", body: { password }, headers });
    return response.headers.get("set-cookie").split(";")[0];
  }
  return {
    api,
    config,
    fetchPath,
    login,
    reopen,
    address: () => app.server.address(),
  };
}

function rawStatus(address, path, headers = {}) {
  return new Promise((success, reject) => {
    const request = httpRequest({ hostname: address.address, port: address.port, path, headers }, (response) => {
      response.resume();
      response.once("end", () => success(response.statusCode));
    });
    request.on("error", reject);
    request.end();
  });
}

test("the public Instagram reels endpoint normalizes and caches the configured profile feed", async (context) => {
  let requests = 0;
  const { api } = await fixture(context, {
    instagapiApiKey: "test-key-not-for-output",
    instagramFetch: async (url, options) => {
      requests += 1;
      assert.equal(url.hostname, "api.instagapi.com");
      assert.equal(url.pathname, "/api/user/reels");
      assert.equal(url.searchParams.get("username_or_id"), "jumbotravels");
      assert.equal(url.searchParams.get("count"), "6");
      assert.equal(options.headers["X-Api-Key"], "test-key-not-for-output");
      return {
        ok: true,
        json: async () => ({
          data: { items: [
            {
              id: "reel-123",
              code: "AbC123",
              video_url: "https://cdn.instagram.test/reel.mp4?token=temporary",
              thumbnail_url: "https://cdn.instagram.test/reel.jpg",
              caption_text: "A new island escape.\nPlan with Jumbo Travel.",
            },
            { id: "invalid", video_url: "http://cdn.instagram.test/not-secure.mp4" },
          ] },
        }),
      };
    },
  });

  const { value } = await api("/api/instagram/reels");
  assert.equal(value.mode, "both");
  assert.deepEqual(value.reels, [{
    sourceType: "upload",
    id: "instagram-reel-123",
    title: "A new island escape.",
    location: "Jumbo Travel",
    subtitle: "Plan with Jumbo Travel.",
    poster: "https://cdn.instagram.test/reel.jpg",
    src: "https://cdn.instagram.test/reel.mp4?token=temporary",
    instagramUrl: "https://www.instagram.com/reel/AbC123/",
  }]);
  assert.equal(JSON.stringify(value).includes("test-key-not-for-output"), false);
  assert.deepEqual((await api("/api/instagram/reels")).value, value);
  assert.equal(requests, 1);
});

test("the public Instagram reels endpoint reports a missing API key without making a request", async (context) => {
  let requests = 0;
  const { api } = await fixture(context, {
    instagramFetch: async () => {
      requests += 1;
      throw new Error("The unconfigured feed must not make a request.");
    },
  });

  const { value } = await api("/api/instagram/reels", { status: 503 });
  assert.deepEqual(value, { error: "The Instagram API key is not configured.", mode: "both" });
  assert.equal(requests, 0);
});

test("staff can persist the public video feed mode", async (context) => {
  let requests = 0;
  const { api, login, reopen } = await fixture(context, {
    instagapiApiKey: "test-key-not-for-output",
    instagramFetch: async () => {
      requests += 1;
      return { ok: true, json: async () => ({ data: { items: [] } }) };
    },
  });
  const cookie = await login();

  assert.deepEqual((await api("/api/admin/video-feed-mode", { cookie })).value, {
    mode: "both",
    apiConfigured: true,
  });
  await api("/api/admin/video-feed-mode", { status: 400, method: "PUT", cookie, body: { mode: "invalid" } });
  assert.deepEqual((await api("/api/admin/video-feed-mode", {
    method: "PUT",
    cookie,
    body: { mode: "upload" },
  })).value, { mode: "upload", apiConfigured: true });
  assert.deepEqual((await api("/api/instagram/reels")).value, { mode: "upload", reels: [] });
  assert.equal(requests, 0);

  await reopen();
  assert.deepEqual((await api("/api/admin/video-feed-mode", { cookie })).value, {
    mode: "upload",
    apiConfigured: true,
  });
});

const samplePackage = {
  title: "Madeira walking holiday",
  destination: "Madeira",
  category: "Hiking",
  duration: "5 nights",
  image: "https://cdn.example.test/madeira.jpg",
  badge: "Guided trip",
  description: "Explore the island on foot.",
  inclusions: ["Local guide"],
  context: "Ask about availability.",
};

const sampleVideo = {
  title: "Madeira",
  location: "Portugal",
  subtitle: "A walk above the clouds",
  poster: samplePackage.image,
  src: "https://cdn.example.test/madeira.MP4?token=sample",
  captions: "https://cdn.example.test/madeira.vtt",
};

test("staff sessions are opaque, expire, require an exact write origin, and can be revoked", async (context) => {
  const { api, config, login, reopen } = await fixture(context);
  assert.deepEqual((await api("/api/admin/session")).value, { authenticated: false });
  await api("/api/admin/content", { status: 401 });
  await api("/api/admin/login", {
    status: 403,
    method: "POST",
    body: { password },
    headers: { Origin: "http://localhost:5173.evil.test" },
  });
  await api("/api/admin/login", { status: 401, method: "POST", body: { password: "incorrect" } });
  const { response } = await api("/api/admin/login", { method: "POST", body: { password } });
  const cookieHeader = response.headers.get("set-cookie");
  assert.match(cookieHeader, /jumbo_admin=[A-Za-z0-9_-]{43}; Path=\/api\/admin; HttpOnly; SameSite=Strict; Max-Age=28800/);
  const cookie = cookieHeader.split(";")[0];
  assert.deepEqual((await api("/api/admin/session", { cookie })).value, { authenticated: true });
  await api("/api/admin/packages", {
    status: 403,
    method: "POST",
    cookie,
    body: { draft: {} },
    headers: { Origin: "http://localhost:5174" },
  });

  const database = new DatabaseSync(join(config.dataDir, "content.sqlite"));
  try {
    const session = database.prepare("SELECT token_hash, expires_at FROM sessions").get();
    assert.match(session.token_hash, /^[a-f0-9]{64}$/);
    assert.ok(session.expires_at > Date.now());
    await reopen();
    assert.deepEqual((await api("/api/admin/session", { cookie })).value, { authenticated: true });
    database.exec("UPDATE sessions SET expires_at = 0");
    assert.deepEqual((await api("/api/admin/session", { cookie })).value, { authenticated: false });
  } finally {
    database.close();
  }

  const second = await login({ Origin: "http://127.0.0.1:5173" });
  const logout = await api("/api/admin/logout", { method: "POST", body: {}, cookie: second });
  assert.match(logout.response.headers.get("set-cookie"), /Max-Age=0/);
  await api("/api/admin/content", { status: 401, cookie: second });
});

test("HTTPS staff login emits a Secure cookie and repeated failures are rate limited", async (context) => {
  const secureOrigin = "https://staff.example.test";
  const { api, fetchPath } = await fixture(context, { origins: [secureOrigin] });
  const headers = { Origin: secureOrigin };
  const signedIn = await api("/api/admin/login", { method: "POST", body: { password }, headers });
  assert.match(signedIn.response.headers.get("set-cookie"), /; Secure$/);
  const attempts = await Promise.all(Array.from({ length: 9 }, () => fetchPath("/api/admin/login", {
    method: "POST",
    headers: { ...bodyHeaders, ...headers },
    body: JSON.stringify({ password: "incorrect" }),
  })));
  for (const response of attempts) await response.json();
  assert.deepEqual(attempts.map((response) => response.status).sort(), [401, 401, 401, 401, 401, 401, 401, 401, 429]);
  assert.ok(Number(attempts.find((response) => response.status === 429).headers.get("retry-after")) > 0);
});

test("drafts, publication, ordering, and deletion persist independently", async (context) => {
  const { api, login, reopen } = await fixture(context);
  const cookie = await login();
  const admin = async () => (await api("/api/admin/content", { cookie })).value;
  const published = async () => parsePublishedContent((await api("/api/content")).value);
  const mutate = (path, method, body, status) => api(`/api/admin/${path}`, { method, body, status, cookie });
  const seeded = await published();
  assert.equal(seeded.packages.length, seedPackages.length);
  assert.equal(seeded.videos.length, 3);
  assert.ok((await admin()).packages.every(({ status }) => status === "published"));

  const { value: { id } } = await mutate("packages", "POST", { draft: { id: "do-not-use", title: "Early draft" } });
  assert.notEqual(id, "do-not-use");
  assert.equal((await admin()).packages.find((entry) => entry.id === id).status, "draft");
  assert.deepEqual(await published(), seeded);
  await mutate(`packages/${id}/publish`, "POST", { revision: 1 }, 400);
  await mutate(`packages/${id}`, "PUT", { draft: { ...samplePackage, category: "All" }, revision: 1 }, 400);
  await mutate(`packages/${id}`, "PUT", { draft: { ...samplePackage, id: "wrong-id" }, revision: 1 });
  await mutate(`packages/${id}/publish`, "POST", { revision: 1 }, 409);
  await mutate(`packages/${id}/publish`, "POST", { revision: 2 });
  assert.deepEqual((await published()).packages.at(-1), { id, ...samplePackage });

  await mutate(`packages/${id}`, "PUT", { draft: { ...samplePackage, title: "Revised holiday" }, revision: 3 });
  assert.equal((await admin()).packages.find((entry) => entry.id === id).status, "modified");
  assert.equal((await published()).packages.at(-1).title, samplePackage.title);

  const draftIds = (await admin()).packages.map((entry) => entry.id).reverse();
  await mutate("packages/order", "PUT", { ids: draftIds.slice(1) }, 409);
  await mutate("packages/order", "PUT", { ids: [...draftIds, id] }, 400);
  const { value: draftOnly } = await mutate("packages", "POST", { draft: { title: "Never published" } });
  const expectedIds = (await admin()).packages.map((entry) => entry.id);
  await mutate("packages/order", "PUT", { ids: [draftOnly.id, ...draftIds], expectedIds });
  await mutate("packages/order", "PUT", { ids: expectedIds, expectedIds }, 409);
  assert.deepEqual((await admin()).packages.map((entry) => entry.id), [draftOnly.id, ...draftIds]);
  assert.deepEqual((await published()).packages.map((entry) => entry.id), draftIds);
  await mutate(`packages/${id}/publish`, "POST", { revision: 4 });
  assert.equal((await published()).packages[0].title, "Revised holiday");
  await mutate(`packages/${id}/unpublish`, "POST", { revision: 5 });
  assert.ok(!(await published()).packages.some((entry) => entry.id === id));
  assert.equal((await admin()).packages.find((entry) => entry.id === id).draft.title, "Revised holiday");

  await mutate("videos", "POST", { draft: { ...sampleVideo, src: "https://cdn.example.test/madeira" } }, 400);
  await mutate("videos", "POST", { draft: { ...sampleVideo, captions: "https://cdn.example.test/file.txt" } }, 400);
  await mutate("videos", "POST", { draft: { ...sampleVideo, poster: "https://cdn.example.test:8443/poster.jpg" } }, 400);
  await mutate("videos", "POST", { draft: { ...sampleVideo, instagramUrl: "https://fake.example.test/p/abc" } }, 400);
  const { value: film } = await mutate("videos", "POST", { draft: sampleVideo });
  await mutate(`videos/${film.id}/publish`, "POST", { revision: 1 });
  await reopen();
  assert.deepEqual((await published()).videos.at(-1), { id: film.id, ...sampleVideo });

  const saved = await admin();
  for (const kind of ["packages", "videos"]) {
    for (const { id: entryId, revision } of saved[kind]) {
      await mutate(`${kind}/${entryId}`, "DELETE", { revision });
    }
  }
  await reopen();
  assert.deepEqual(await published(), { packages: [], videos: [], destinations: [] });
  assert.deepEqual(await admin(), { packages: [], videos: [] });
});

test("media uploads validate bytes, persist, and support MP4 range requests", async (context) => {
  const { api, config, fetchPath, login, reopen } = await fixture(context);
  const cookie = await login();
  const image = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/n1sAAAAASUVORK5CYII=", "base64");
  const video = Buffer.concat([
    Buffer.from([0, 0, 0, 24]), Buffer.from("ftypisom"), Buffer.from([0, 0, 2, 0]),
    Buffer.from("isommp42"), Buffer.from([0, 0, 0, 12]), Buffer.from("mdatdata"),
  ]);
  const upload = (type, bytes, session = cookie) => fetchPath("/api/admin/media", {
    method: "POST",
    headers: { Origin: origin, Cookie: session, "Content-Type": type },
    body: bytes,
  });
  assert.equal((await upload("image/png", image, "")).status, 401);
  assert.equal((await upload("image/svg+xml", Buffer.from("<svg/>"))).status, 415);
  assert.equal((await upload("image/png", Buffer.from("<script>fake</script>"))).status, 415);
  assert.equal((await upload("image/png", Buffer.alloc(10 * 1024 * 1024 + 1))).status, 413);
  const imageResponse = await upload("image/png", image);
  const videoResponse = await upload("video/mp4", video);
  assert.equal(imageResponse.status, 200);
  assert.equal(videoResponse.status, 200);
  const { url: imageUrl } = await imageResponse.json();
  const { url: videoUrl } = await videoResponse.json();
  assert.match(imageUrl, /^\/media\/[a-f0-9-]{36}\.png$/);
  assert.match(videoUrl, /^\/media\/[a-f0-9-]{36}\.mp4$/);
  assert.equal((await readdir(join(config.dataDir, "media"))).length, 2);

  const { value: { id } } = await api("/api/admin/videos", {
    method: "POST",
    cookie,
    body: { draft: { ...sampleVideo, poster: imageUrl, src: videoUrl } },
  });
  await api(`/api/admin/videos/${id}/publish`, { method: "POST", cookie, body: { revision: 1 } });
  await reopen();
  const imageFile = await fetchPath(imageUrl);
  assert.equal(imageFile.headers.get("content-type"), "image/png");
  assert.equal(imageFile.headers.get("x-content-type-options"), "nosniff");
  assert.deepEqual(Buffer.from(await imageFile.arrayBuffer()), image);

  const partial = await fetchPath(videoUrl, { headers: { Range: "bytes=4-7" } });
  assert.equal(partial.status, 206);
  assert.equal(partial.headers.get("content-type"), "video/mp4");
  assert.equal(partial.headers.get("accept-ranges"), "bytes");
  assert.equal(partial.headers.get("content-range"), `bytes 4-7/${video.length}`);
  assert.equal(await partial.text(), "ftyp");
  const suffix = await fetchPath(videoUrl, { headers: { Range: "bytes=-4" } });
  assert.equal(suffix.status, 206);
  assert.equal(await suffix.text(), "data");
  const head = await fetchPath(videoUrl, { method: "HEAD" });
  assert.equal(head.headers.get("content-length"), String(video.length));
  assert.equal(await head.text(), "");
  assert.equal((await fetchPath(videoUrl, { headers: { Range: "bytes=999-" } })).status, 416);
});

test("built public and staff entry pages are served without exposing backend files", async (context) => {
  const { address, config, fetchPath } = await fixture(context);
  await mkdir(join(config.distDir, "backend"), { recursive: true });
  await writeFile(join(config.distDir, "index.html"), "<title>Public</title>");
  assert.equal(await (await fetchPath("/design-5")).text(), "<title>Public</title>");
  await writeFile(join(config.distDir, "backend", "index.html"), "<title>Staff</title>");
  assert.equal(await (await fetchPath("/")).text(), "<title>Public</title>");
  for (const [path, location] of [
    ["/design-3/", "/"],
    ["/design-5?design=1&source=instagram", "/?source=instagram"],
    ["/?design=4&source=instagram&design=5", "/?source=instagram"],
  ]) {
    const legacy = await fetchPath(path, { redirect: "manual" });
    assert.equal(legacy.status, 308);
    assert.equal(legacy.headers.get("location"), location);
  }
  assert.equal((await fetchPath("/?source=instagram", { redirect: "manual" })).status, 200);
  const redirect = await fetchPath("/backend?view=staff", { redirect: "manual" });
  assert.equal(redirect.status, 308);
  assert.equal(redirect.headers.get("location"), "/staff?view=staff");
  for (const oldPath of ["/backend/", "/backend/index.html", "/staff/", "/staff/index.html"]) {
    const old = await fetchPath(oldPath, { redirect: "manual" });
    assert.equal(old.status, 308);
    assert.equal(old.headers.get("location"), "/staff");
  }
  const staff = await fetchPath("/staff");
  assert.equal(staff.headers.get("x-robots-tag"), "noindex");
  assert.equal(await staff.text(), "<title>Staff</title>");
  assert.equal(staff.headers.get("x-frame-options"), "DENY");
  assert.equal(staff.headers.get("content-security-policy"), null);
  assert.equal(staff.headers.get("strict-transport-security"), null);
  assert.equal(await rawStatus(address(), "/backend/%2e%2e/content.sqlite"), 400);
  assert.equal(await rawStatus(address(), "/backend/%5c..%5ccontent.sqlite"), 400);
  assert.equal((await fetchPath("/backend/.env")).status, 404);
  await writeFile(join(config.distDir, "content.sqlite"), "Private database");
  await writeFile(join(config.distDir, "backup.zip"), "Private archive");
  assert.equal((await fetchPath("/content.sqlite")).status, 404);
  assert.equal((await fetchPath("/backup.zip")).status, 404);
});

test("production requires a working deployment and protects public and staff responses", async (context) => {
  const dataDir = await mkdtemp(join(tmpdir(), "jumbo-production-"));
  const distDir = join(dataDir, "dist");
  const previousEnvironment = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  context.after(async () => {
    if (previousEnvironment === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousEnvironment;
    await rm(dataDir, { recursive: true, force: true });
  });

  const config = { dataDir, distDir, origins: ["https://staff.example.test"] };
  assert.throws(() => createApplication({ ...config, origins: [origin] }), /Set PUBLIC_ORIGIN/);
  assert.throws(() => createApplication(config), /Run npm run build/);
  await mkdir(join(distDir, "backend"), { recursive: true });
  await writeFile(join(distDir, "index.html"), "<title>Public</title>");
  assert.throws(() => createApplication(config), /Run npm run build/);
  await writeFile(join(distDir, "backend", "index.html"), "<title>Staff</title>");
  assert.throws(() => createApplication(config), /Set a valid staff password/);

  await setAdminPassword(password, config);
  const app = createApplication(config);
  try {
    const listening = once(app.server, "listening");
    app.server.listen(0, "127.0.0.1");
    await listening;
    const base = `http://127.0.0.1:${app.server.address().port}`;
    for (const path of ["/", "/staff", "/api/admin/session"]) {
      const response = await fetch(`${base}${path}`);
      assert.equal(response.status, 200);
      assert.equal(response.headers.get("strict-transport-security"), "max-age=31536000");
      assert.equal(response.headers.get("x-frame-options"), "DENY");
      assert.match(response.headers.get("permissions-policy"), /geolocation=\(\)/);
      assert.equal(response.headers.get("x-robots-tag"), path === "/" ? null : "noindex");
      const policy = response.headers.get("content-security-policy");
      assert.match(policy, /script-src 'self' https:\/\/www\.instagram\.com https:\/\/platform\.instagram\.com;/);
      assert.match(policy, /font-src 'self' https:\/\/fonts\.gstatic\.com;/);
      assert.match(policy, /frame-src https:\/\/www\.instagram\.com;/);
      assert.match(policy, /frame-ancestors 'none';/);
      await response.text();
    }
  } finally {
    await app.close();
  }
});

test("staff can configure and persist homepage categories and filters", async (context) => {
  const { api, login, reopen } = await fixture(context);
  const cookie = await login();

  const initial = (await api("/api/categories")).value;
  assert.deepEqual(initial.categories, ["Winter escapes", "Family", "Beach", "City breaks", "Cruises", "Deserts"]);
  assert.deepEqual(initial.images, {});

  await api("/api/admin/categories", { status: 401 });
  await api("/api/admin/categories", { status: 400, method: "PUT", cookie, body: { categories: [] } });
  await api("/api/admin/categories", { status: 400, method: "PUT", cookie, body: { categories: ["All", "Beach"] } });
  await api("/api/admin/categories", { status: 400, method: "PUT", cookie, body: { categories: ["Beach", "beach"] } });
  await api("/api/admin/categories", {
    status: 400,
    method: "PUT",
    cookie,
    body: { categories: ["Beach"], images: { Beach: "javascript:alert(1)" } },
  });
  await api("/api/admin/categories", {
    status: 400,
    method: "PUT",
    cookie,
    body: { categories: ["Beach"], images: { Other: "/media/123e4567-e89b-12d3-a456-426614174000.jpg" } },
  });

  const updated = ["Honeymoon", "Beach", "Winter escapes", "Family"];
  const updatedImages = {
    Honeymoon: "/media/123e4567-e89b-12d3-a456-426614174000.jpg",
    Beach: "https://images.example.com/beach.webp",
    "Winter escapes": "/images/hero/sunrise-ridge.webp",
  };
  const saved = (await api("/api/admin/categories", {
    method: "PUT",
    cookie,
    body: { categories: updated, images: updatedImages },
  })).value;
  assert.deepEqual(saved.categories, updated);
  assert.deepEqual(saved.images, updatedImages);
  assert.deepEqual((await api("/api/categories")).value.images, updatedImages);

  const preserved = (await api("/api/admin/categories", { method: "PUT", cookie, body: { categories: updated } })).value;
  assert.deepEqual(preserved.images, updatedImages);

  await reopen();
  assert.deepEqual((await api("/api/categories")).value.categories, updated);
  assert.deepEqual((await api("/api/categories")).value.images, updatedImages);
  assert.deepEqual((await api("/api/admin/categories", { cookie })).value.categories, updated);
});
test("integration settings require a session and origin, persist overrides, and mask secrets", async (context) => {
  const { api, login, reopen, config } = await fixture(context, { instagapiApiKey: "environment-secret" });
  await api("/api/admin/integration-settings", { status: 401 });
  const cookie = await login();
  await api("/api/admin/integration-settings", { method: "PUT", cookie, body: { metaAccessToken: "meta-secret", metaAccountId: "123" }, headers: { Origin: "https://evil.example" }, status: 403 });
  const saved = await api("/api/admin/integration-settings", { method: "PUT", cookie, body: { metaAccessToken: "meta-secret", metaAccountId: "123" } });
  assert.equal(saved.value.settings.metaAccessTokenConfigured, true);
  assert.equal(JSON.stringify(saved.value).includes("meta-secret"), false);
  const db = new DatabaseSync(join(config.dataDir, "content.sqlite"));
  const raw = db.prepare("SELECT value FROM settings WHERE key = ?").get("integration_settings").value;
  db.close();
  assert.equal(raw.includes("environment-secret"), false);
  assert.equal(raw.includes("meta-secret"), false);
  await reopen();
  const current = await api("/api/admin/integration-settings", { cookie });
  assert.equal(current.value.settings.metaAccountId, "123");
  await api("/api/admin/integration-settings", { method: "PUT", cookie, body: { enquiryWebhookUrl: "https://evil.example/" }, status: 400 });
});
test("Google check is protected and sends no enquiry", async (context) => {
  let calls = 0;
  const { api, login } = await fixture(context, { enquiryWebhookUrl: "https://script.google.com/macros/s/test/exec", enquiryWebhookSecret: "secret", enquiryFetch: async (url, init) => {
    calls++;
    const body = JSON.parse(init.body);
    assert.equal(body.action, "check");
    assert.equal(body.enquiry, undefined);
    return { ok: true, json: async () => ({ ok: true, checked: true, sheetId: "sheet123" }) };
  } });
  await api("/api/admin/integration-settings/check-google", { method: "POST", body: {}, status: 401 });
  const cookie = await login();
  await api("/api/admin/integration-settings", { method: "PUT", cookie, body: { enquiryWebhookUrl: "https://script.google.com/macros/s/different/exec" }, status: 400 });
  await api("/api/admin/integration-settings", { method: "PUT", cookie, body: { sheetUrl: "https://docs.google.com/spreadsheets/d/sheet123/edit" } });
  await api("/api/admin/integration-settings", { method: "PUT", cookie, body: { sheetUrl: "https://docs.google.com/spreadsheets/d/" }, status: 400 });
  const result = await api("/api/admin/integration-settings/check-google", { method: "POST", cookie, body: {} });
  assert.equal(result.value.ok, true);
  assert.equal(calls, 1);
  await api("/api/admin/integration-settings", { method: "PUT", cookie, body: { sheetUrl: "https://docs.google.com/spreadsheets/d/other/edit" } });
  const mismatch = await api("/api/admin/integration-settings/check-google", { method: "POST", cookie, body: {} });
  assert.equal(mismatch.value.ok, false);
});

test("Meta is the primary public feed and staff can verify and renew its token without exposing secrets", async (context) => {
  const calls = [];
  const { api, login } = await fixture(context, {
    metaAccessToken: "old-meta-secret",
    metaAccountId: "123",
    instagapiApiKey: "demo-secret",
    instagramFetch: async (url, init) => {
      const endpoint = new URL(url);
      calls.push(endpoint.pathname);
      if (endpoint.pathname === "/refresh_access_token") {
        assert.equal(endpoint.searchParams.get("access_token"), "old-meta-secret");
        return Response.json({ access_token: "new-meta-secret", expires_in: 5184000 });
      }
      assert.equal(endpoint.hostname, "graph.instagram.com");
      if (endpoint.pathname.endsWith("/me")) return Response.json({ id: "123", user_id: "123", username: "jumbotravels" });
      assert.equal(init.headers.Authorization, "Bearer new-meta-secret");
      return Response.json({ data: [{ id: "reel1", media_type: "VIDEO", media_product_type: "REELS", media_url: "https://cdn.example.com/reel.mp4", permalink: "https://www.instagram.com/reel/abc/" }] });
    },
  });
  await api("/api/admin/integration-settings/check-meta", { method: "POST", body: {}, status: 401 });
  const cookie = await login();
  const verified = await api("/api/admin/integration-settings/check-meta", { method: "POST", body: {}, cookie });
  assert.equal(verified.value.ok, true);
  const renewed = await api("/api/admin/integration-settings/refresh-meta", { method: "POST", body: {}, cookie });
  assert.deepEqual(renewed.value, { ok: true, expiresIn: 5184000 });
  assert.equal(JSON.stringify(renewed.value).includes("new-meta-secret"), false);
  const feed = await api("/api/instagram/reels");
  assert.equal(feed.value.reels.length, 1);
  assert.equal(calls.length, 3);
});
