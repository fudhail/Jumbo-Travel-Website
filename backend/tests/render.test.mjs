import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
function cleanEnvironment(extra = {}) {
  const env = { ...process.env };
  for (const key of ["HOST", "PORT", "PUBLIC_ORIGIN", "RENDER", "RENDER_EXTERNAL_URL", "DATA_DIR", "ADMIN_PASSWORD_HASH", "ADMIN_PASSWORD", "NODE_ENV"]) delete env[key];
  return { ...env, ...extra };
}
function configuration(extra) {
  return spawnSync(process.execPath, ["--input-type=module", "-e", 'import { getConfig } from "./backend/server/config.mjs"; const c=getConfig({requireProductionOrigin:true}); console.log(JSON.stringify({host:c.host,port:c.port,origins:[...c.allowedOrigins]}));'], { cwd: root, env: cleanEnvironment(extra), encoding: "utf8" });
}

test("Render defaults use its HTTPS origin, public interface and assigned port", () => {
  const result = configuration({ NODE_ENV: "production", RENDER: "true", RENDER_EXTERNAL_URL: "https://jumbo-test.onrender.com", PORT: "10000" });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), { host: "0.0.0.0", port: 10000, origins: ["https://jumbo-test.onrender.com"] });
});

test("explicit public origin overrides Render and invalid or absent HTTPS still fails closed", () => {
  const explicit = configuration({ NODE_ENV: "production", RENDER: "true", RENDER_EXTERNAL_URL: "https://jumbo-test.onrender.com", PUBLIC_ORIGIN: "https://travel.example.com" });
  assert.equal(explicit.status, 0, explicit.stderr);
  assert.deepEqual(JSON.parse(explicit.stdout).origins, ["https://travel.example.com"]);
  for (const env of [
    { NODE_ENV: "production", RENDER: "true", RENDER_EXTERNAL_URL: "http://example.com" },
    { NODE_ENV: "production", RENDER_EXTERNAL_URL: "https://example.com" },
  ]) {
    const result = configuration(env);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /HTTPS origin/);
  }
  const local = configuration({});
  assert.equal(local.status, 0, local.stderr);
  assert.equal(JSON.parse(local.stdout).host, "127.0.0.1");
});

test("npm start's launcher serves the built frontend, staff and API on one Render port without Vite", { timeout: 20000 }, async context => {
  const dataDir = await mkdtemp(join(tmpdir(), "jumbo-render-test-"));
  const child = spawn(process.execPath, ["--experimental-strip-types", "backend/launch.mjs"], {
    cwd: root,
    env: cleanEnvironment({ RENDER: "true", RENDER_EXTERNAL_URL: "https://jumbo-test.onrender.com", PORT: "0", DATA_DIR: dataDir, ADMIN_PASSWORD: "Temporary-render-test-password-123" }),
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  let errors = "";
  child.stderr.on("data", chunk => { errors += chunk; });
  context.after(async () => {
    if (child.exitCode === null && child.signalCode === null) { child.kill(); await once(child, "exit"); }
    assert.equal(dirname(resolve(dataDir)), resolve(tmpdir()));
    assert(basename(dataDir).startsWith("jumbo-render-test-"));
    await rm(dataDir, { recursive: true, force: true });
  });
  const port = await new Promise((done, fail) => {
    const timer = setTimeout(() => fail(new Error(`Render startup timed out: ${errors}`)), 12000);
    child.once("error", error => { clearTimeout(timer); fail(error); });
    child.once("exit", code => { clearTimeout(timer); fail(new Error(`Render startup exited ${code}: ${errors}`)); });
    child.stdout.on("data", chunk => {
      output += chunk;
      const match = output.match(/listening on 0\.0\.0\.0:(\d+)/);
      if (match) { clearTimeout(timer); done(Number(match[1])); }
    });
  });
  for (const path of ["/", "/backend/", "/api/content"]) {
    const response = await fetch(`http://127.0.0.1:${port}${path}`);
    assert.equal(response.status, 200, path);
    assert(response.headers.get("content-security-policy"));
  }
  const login = await fetch(`http://127.0.0.1:${port}/api/admin/login`, {
    method: "POST", headers: { Origin: "https://jumbo-test.onrender.com", "Content-Type": "application/json" },
    body: JSON.stringify({ password: "Temporary-render-test-password-123" }),
  });
  assert.equal(login.status, 200);
  assert(login.headers.get("set-cookie")?.includes("Secure"));
  const cookie = login.headers.get("set-cookie").split(";")[0];
  const admin = await (await fetch(`http://127.0.0.1:${port}/api/admin/content`, { headers: { Cookie: cookie } })).json();
  for (const entry of admin.videos) {
    const published = await fetch(`http://127.0.0.1:${port}/api/admin/videos/${entry.id}/publish`, {
      method: "POST",
      headers: { Cookie: cookie, Origin: "https://jumbo-test.onrender.com", "Content-Type": "application/json" },
      body: JSON.stringify({ revision: entry.revision }),
    });
    assert.equal(published.status, 200, await published.text());
  }
  assert(!output.includes("Temporary-render-test-password-123"));
  assert(!output.includes("VITE"));
});
