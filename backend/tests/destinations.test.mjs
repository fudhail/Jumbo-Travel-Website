import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { seedPackages } from "../../src/data/packages.ts";
import { setAdminPassword } from "../server/auth.mjs";
import { createApplication } from "../server/index.mjs";
import { openStore } from "../server/store.mjs";

test("destination publication and ordering persist without exposing drafts", async (t) => {
  const dataDir = await mkdtemp(join(tmpdir(), "jumbo-destinations-"));
  const config = { dataDir, distDir: join(dataDir, "dist") };
  const password = randomUUID();
  let app;
  let base;
  t.after(async () => {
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

  let cookie;
  async function request(path, status, { method, body, origin = "http://localhost:5173" } = {}) {
    const response = await fetch(`${base}${path}`, {
      method,
      body: body === undefined ? undefined : JSON.stringify(body),
      headers: {
        ...(body === undefined ? {} : { Origin: origin, "Content-Type": "application/json" }),
        ...(cookie ? { Cookie: cookie } : {}),
      },
    });
    const data = await response.json();
    assert.equal(response.status, status, `${method ?? "GET"} ${path}: ${JSON.stringify(data)}`);
    return { data, response };
  }
  const admin = "/api/admin/destinations";
  const publicDestinations = async () => (await request("/api/content", 200)).data.destinations;
  const adminDestinations = async () => (await request(admin, 200)).data.destinations;
  const defaults = await publicDestinations();
  assert.equal(defaults.length, 12);
  assert.deepEqual(defaults.slice(0, 3).map(({ packageId }) => packageId), ["istanbul", "greece", "sri-lanka"]);
  await request(admin, 401);
  const login = await request("/api/admin/login", 200, { method: "POST", body: { password } });
  cookie = login.response.headers.get("set-cookie").split(";")[0];

  const draft = {
    name: "Test destination",
    country: "Test country",
    image: "https://example.com/destination.jpg",
    description: "See the coastline.",
    packageId: "istanbul",
  };
  await request(admin, 403, { method: "POST", body: { draft }, origin: "https://other.example" });
  await request(admin, 400, { method: "POST", body: { draft: { ...draft, image: "http://example.com/image.jpg" } } });
  const { data: { id } } = await request(admin, 200, { method: "POST", body: { draft: { ...draft, packageId: "missing-package" } } });
  const item = `${admin}/${id}`;
  assert.equal((await adminDestinations()).at(-1).status, "draft");
  assert.deepEqual(await publicDestinations(), defaults);
  const publish = (status, revision) => request(`${item}/publish`, status, { method: "POST", body: { revision } });
  const save = (status, next, revision) => request(item, status, { method: "PUT", body: { draft: next, revision } });
  await publish(400, 1);
  await save(200, { ...draft, image: `/media/${randomUUID()}.jpg` }, 1);
  await publish(400, 2);
  await save(200, draft, 2);
  await publish(409, 2);
  await publish(200, 3);
  assert.deepEqual((await publicDestinations()).at(-1), { id, ...draft });
  const edit = { ...draft, name: "Edited destination" };
  await save(200, edit, 4);
  assert.equal((await adminDestinations()).at(-1).status, "modified");
  assert.deepEqual((await publicDestinations()).at(-1), { id, ...draft });
  const originalOrder = (await adminDestinations()).map(({ id: entryId }) => entryId);
  const order = [id, ...originalOrder.slice(0, -1)];
  await request(`${admin}/order`, 200, { method: "PUT", body: { ids: order, expectedIds: originalOrder } });
  await request(`${admin}/order`, 409, { method: "PUT", body: { ids: originalOrder, expectedIds: originalOrder } });
  await reopen();
  assert.deepEqual((await publicDestinations()).map(({ id: entryId }) => entryId), order);
  assert.deepEqual((await adminDestinations())[0], { id, draft: { id, ...edit }, status: "modified", revision: 5 });

  const packagePath = "/api/admin/packages/istanbul";
  const { data: content } = await request("/api/admin/content", 200);
  const { revision: packageRevision } = content.packages.find(({ id: entryId }) => entryId === "istanbul");
  await request(`${packagePath}/unpublish`, 200, { method: "POST", body: { revision: packageRevision } });
  assert.equal((await publicDestinations()).some(({ packageId }) => packageId === "istanbul"), false);
  await publish(400, 5);
  await request(`${packagePath}/publish`, 200, { method: "POST", body: { revision: packageRevision + 1 } });
  assert.equal((await publicDestinations())[0].id, id);
  await request(`${item}/unpublish`, 200, { method: "POST", body: { revision: 5 } });
  await request(item, 200, { method: "DELETE", body: { revision: 6 } });
  await reopen();
  assert.deepEqual(await publicDestinations(), defaults);
  assert.equal((await adminDestinations()).length, 12);
});

test("additional package seeding preserves existing staff content and runs only once", () => {
  const store = openStore(":memory:");
  try {
    const base = seedPackages[0];
    const existing = { ...base, id: "sample-existing", title: "Staff draft" };
    const fresh = { ...base, id: "sample-new" };
    store.seed(() => ({ packages: [base], videos: [] }));
    store.create("packages", existing.id, existing);
    store.seedAdditionalPackages([]);
    store.seedAdditionalPackages([{ ...existing, title: "Seed title" }, fresh]);
    const [seededBase, staffDraft, seededFresh] = store.listAdmin().packages;
    assert.deepEqual(seededBase.draft, base);
    assert.deepEqual(staffDraft, { id: existing.id, draft: existing, status: "draft", revision: 1 });
    assert.deepEqual(seededFresh, { id: fresh.id, draft: fresh, status: "published", revision: 1 });
    store.remove("packages", fresh.id, 1);
    store.seedAdditionalPackages([fresh]);
    assert.equal(store.listAdmin().packages.length, 2);
  } finally {
    store.close();
  }
});
