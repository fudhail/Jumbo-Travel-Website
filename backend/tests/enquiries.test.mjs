import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { once } from "node:events";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { setAdminPassword } from "../server/auth.mjs";
import { createApplication } from "../server/index.mjs";
import { openStore } from "../server/store.mjs";
import { createEnquiryDelivery } from "../server/enquiry-delivery.mjs";

const origin = "http://localhost:5173";
const password = randomUUID();
const publicPath = "/api/enquiries";
const staffPath = "/api/admin/enquiries";

test("general enquiries queue once and retry delivery until the reference is acknowledged", async () => {
  const store = openStore(":memory:");
  const fields = { submissionId: randomUUID(), packageId: "general-enquiry", name: "Test Traveller", email: "test@example.com", phone: "", departure: "", adults: 2, children: 0, message: "Visa question" };
  const submitted = store.submitEnquiry(fields, () => {});
  assert.equal(store.submitEnquiry(fields, () => assert.fail("Replay must not queue twice")).created, false);
  assert.equal(store.pendingEnquiryDeliveries().length, 1);
  const requests = [];
  const delivery = createEnquiryDelivery(store, {
    enquiryWebhookUrl: "https://script.google.com/macros/s/test/exec", enquiryWebhookSecret: "test-secret", enquiryRecipient: "fudhailmrahman@gmail.com",
  }, async (url, options) => {
    requests.push(JSON.parse(options.body));
    return new Response(JSON.stringify({ ok: true, reference: requests.length === 1 ? "wrong" : submitted.reference }));
  });
  try {
    await delivery.flush();
    assert.equal(store.pendingEnquiryDeliveries().length, 1);
    await delivery.flush();
    assert.equal(store.pendingEnquiryDeliveries().length, 0);
    assert.equal(requests.length, 2);
    assert.equal(requests[1].recipient, "fudhailmrahman@gmail.com");
    assert.equal(requests[1].enquiry.packageTitle, "General travel enquiry");
    assert.equal(requests[1].enquiry.message, "Visa question");
    assert.equal("notes" in requests[1].enquiry, false);
  } finally {
    await delivery.close();
    store.close();
  }
});

async function fixture(t) {
  const dataDir = await mkdtemp(join(tmpdir(), "jumbo-enquiries-"));
  const options = { dataDir, distDir: join(dataDir, "dist") };
  let app;
  let base;
  t.after(async () => {
    await app?.close();
    await rm(dataDir, { recursive: true, force: true });
  });
  await setAdminPassword(password, options);
  async function reopen() {
    await app?.close();
    app = createApplication(options);
    const listening = once(app.server, "listening");
    app.server.listen(0, "127.0.0.1");
    await listening;
    base = `http://127.0.0.1:${app.server.address().port}`;
  }
  await reopen();

  async function call(path, status, { method, body, cookie, headers } = {}) {
    const response = await fetch(`${base}${path}`, {
      method,
      body: body === undefined ? undefined : JSON.stringify(body),
      headers: {
        ...(body === undefined ? {} : { Origin: origin, "Content-Type": "application/json" }),
        ...(cookie ? { Cookie: cookie } : {}),
        ...headers,
      },
    });
    const data = await response.json();
    assert.equal(response.status, status, `${method ?? "GET"} ${path}: ${JSON.stringify(data)}`);
    return { response, data };
  }
  async function login() {
    const { response } = await call("/api/admin/login", 200, { method: "POST", body: { password } });
    return response.headers.get("set-cookie").split(";")[0];
  }
  const { data } = await call("/api/content", 200);
  const published = data.packages[0];
  const sample = () => ({
    submissionId: randomUUID(),
    packageId: published.id,
    name: "Example Traveller",
    email: "traveller@example.com",
    phone: "+91 (123) 456-7890",
    departure: "2035-02-28",
    adults: "2",
    children: "0",
    message: "Please share the itinerary.",
  });
  const submit = (status, body, headers) => call(publicPath, status, { method: "POST", body, headers });
  return { call, login, reopen, published, sample, submit };
}

test("enquiries persist, deduplicate and stay private", async (t) => {
  const { call, login, reopen, published, sample, submit } = await fixture(t);
  const body = sample();
  const { data: created } = await submit(201, { ...body, packageTitle: "Untrusted title" });
  assert.deepEqual(Object.keys(created).sort(), ["id", "reference"]);
  const { data: replay } = await submit(200, { ...body, adults: 2 });
  assert.deepEqual(replay, created);
  await submit(409, { ...body, name: "Someone Else" });
  await call(publicPath, 405);
  await call(`${publicPath}/${created.id}`, 404);
  await call(staffPath, 401);
  const { data: publicContent } = await call("/api/content", 200);
  assert.doesNotMatch(JSON.stringify(publicContent), /traveller@example\.com/);

  await reopen();
  const cookie = await login();
  const { response, data } = await call(staffPath, 200, { cookie });
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(data.total, 1);
  assert.deepEqual(data.enquiries[0], {
    ...created,
    packageId: body.packageId,
    packageTitle: published.title,
    name: body.name,
    email: body.email,
    phone: body.phone,
    departure: body.departure,
    adults: 2,
    children: 0,
    message: body.message,
    status: "new",
    notes: "",
    revision: 1,
    createdAt: data.enquiries[0].createdAt,
    updatedAt: data.enquiries[0].createdAt,
  });
  const { data: content } = await call("/api/admin/content", 200, { cookie });
  const { revision } = content.packages.find(({ id }) => id === published.id);
  await call(`/api/admin/packages/${published.id}/unpublish`, 200, { method: "POST", body: { revision }, cookie });
  await submit(400, sample());
  assert.deepEqual((await submit(200, body)).data, created);
});

test("staff can filter, page, and update enquiries with a revision", async (t) => {
  const { call, login, sample, submit } = await fixture(t);
  const { data: first } = await submit(201, sample());
  await submit(201, sample());
  const cookie = await login();
  const { data: page1 } = await call(`${staffPath}?limit=1`, 200, { cookie });
  const { data: page2 } = await call(`${staffPath}?limit=1&offset=1`, 200, { cookie });
  assert.equal(page1.total, 2);
  assert.equal(page2.total, 2);
  assert.equal(page1.enquiries.length, 1);
  assert.equal(page2.enquiries.length, 1);
  assert.notEqual(page1.enquiries[0].id, page2.enquiries[0].id);
  const path = `${staffPath}/${first.id}`;
  const body = { status: "contacted", notes: "Requested a follow-up", revision: 1 };
  await call(path, 401, { method: "PATCH", body });
  await call(path, 403, { method: "PATCH", body, cookie, headers: { Origin: "https://other.example" } });
  const { data: { enquiry } } = await call(path, 200, { method: "PATCH", body, cookie });
  assert.equal(enquiry.status, body.status);
  assert.equal(enquiry.notes, body.notes);
  assert.equal(enquiry.revision, 2);
  await call(path, 409, { method: "PATCH", body, cookie });
  await call(path, 400, { method: "PATCH", body: { ...body, notes: "x".repeat(2001), revision: 2 }, cookie });
  const { data } = await call(`${staffPath}?status=contacted`, 200, { cookie });
  assert.deepEqual(data, { enquiries: [enquiry], total: 1 });
  await call(`${staffPath}?status=bogus`, 400, { cookie });
});

test("public submissions enforce origin, validation, size and email and peer rate limits", async (t) => {
  const { sample, submit } = await fixture(t);
  await submit(403, sample(), { Origin: "https://other.example" });
  await submit(413, { ...sample(), extra: "x".repeat(8192) });
  for (const fields of [
    { submissionId: "invalid" },
    { packageId: "missing" },
    { name: " " },
    { name: "Example\nTraveller" },
    { email: "\u0000traveller@example.com" },
    { email: "invalid" },
    { phone: "invalid" },
    { phone: "+123\t4567" },
    { adults: "2.5" },
    { children: 31 },
    { departure: "2035-02-29" },
    { message: "x".repeat(701) },
    { message: "Hi\u0000 there" },
  ]) {
    await submit(400, { ...sample(), ...fields });
  }
  const body = { ...sample(), message: "Please share the itinerary.\nThanks!" };
  await submit(201, body);
  for (let index = 0; index < 4; index++) await submit(201, sample());
  const { response } = await submit(429, { ...sample(), email: " Traveller@EXAMPLE.COM " });
  assert.equal(response.headers.get("retry-after"), "600");
  for (let index = 0; index < 95; index++) {
    await submit(201, { ...sample(), email: `traveller-${index}@example.com` });
  }
  await submit(429, { ...sample(), email: "another@example.com" }, { "X-Forwarded-For": "192.0.2.5" });
  await submit(200, body);
});
