import assert from "node:assert/strict";
import test from "node:test";
import { checkMetaInstagramToken, createInstagramReelsLoader, refreshMetaInstagramToken } from "../server/instagram.mjs";

const reel = { id:"one", code:"AbC123", video_url:"https://cdn.example.com/one.mp4", caption:"A trip" };

test("concurrent visitors share a single Instagram provider request", async () => {
  let calls=0, release;
  const gate=new Promise(resolve=>{release=resolve;});
  const load=createInstagramReelsLoader({apiKey:"test",fetchImpl:async()=>{calls++; await gate; return new Response(JSON.stringify({reels:[reel]}));}});
  const requests=[load(),load(),load()];
  assert.equal(calls,1);
  release();
  const results=await Promise.all(requests);
  assert.equal(results[0][0].id,"instagram-one");
  assert.deepEqual(results[0],results[1]);
  assert.equal(calls,1);
});

test("429 without a cache cools down and honors a longer Retry-After", async () => {
  let time=0,calls=0;
  const load=createInstagramReelsLoader({apiKey:"test",now:()=>time,fetchImpl:async()=>{calls++; return calls===1 ? new Response("",{status:429,headers:{"Retry-After":"1800"}}) : new Response(JSON.stringify({reels:[reel]}));}});
  await assert.rejects(load(),error=>error.retryAfterSeconds===1800);
  time=15*60*1000;
  await assert.rejects(load(),error=>error.suppressLog===true && error.retryAfterSeconds===900);
  assert.equal(calls,1);
  time=1800*1000;
  assert.equal((await load()).length,1);
  assert.equal(calls,2);
});

test("stale reels remain available during rate limiting without repeated provider calls", async () => {
  let time=0,calls=0;
  const load=createInstagramReelsLoader({apiKey:"test",now:()=>time,ttlMs:1000,fetchImpl:async()=>{calls++; return calls===1 ? new Response(JSON.stringify({reels:[reel]})) : new Response("",{status:429});}});
  const original=await load();
  time=1001;
  assert.deepEqual(await load(),original);
  for(let i=0;i<5;i++) assert.deepEqual(await load(),original);
  assert.equal(calls,2);
});

test("network failures also cool down instead of retrying on every page load", async () => {
  let calls=0;
  const load=createInstagramReelsLoader({apiKey:"test",fetchImpl:async()=>{calls++; throw new Error("offline");}});
  await assert.rejects(load(),/offline/);
  await assert.rejects(load(),error=>error.suppressLog===true);
  assert.equal(calls,1);
});

test("Meta Instagram is preferred and only returns reels using server authorization", async () => {
  const calls = [];
  const load = createInstagramReelsLoader({
    apiKey: "fallback",
    metaAccessToken: "secret",
    fetchImpl: async (url, options) => {
      calls.push([String(url), options.headers]);
      return new Response(JSON.stringify({
        data: [
          { id: "100", media_type: "VIDEO", media_product_type: "REELS", media_url: "https://cdn.example.com/100.mp4", thumbnail_url: "https://cdn.example.com/100.jpg", permalink: "https://www.instagram.com/reel/AbC123/", caption: "Our trip" },
          { id: "101", media_type: "IMAGE", media_product_type: "FEED", media_url: "https://cdn.example.com/image.jpg" },
        ],
      }));
    },
  });
  const result = await load();
  assert.equal(calls.length, 1);
  assert.match(calls[0][0], /^https:\/\/graph\.instagram\.com\/v\d+\.0\/me\/media\?/);
  assert.equal(calls[0][1].Authorization, "Bearer secret");
  assert.equal(result.length, 1);
  assert.equal(result[0].src, "https://cdn.example.com/100.mp4");
  assert.equal(result[0].poster, "https://cdn.example.com/100.jpg");
  assert.ok(!JSON.stringify(result).includes("secret"));
});

test("Meta failures use InstaGapi and new settings bypass prior cooldown", async () => {
  const calls = [];
  const load = createInstagramReelsLoader({
    apiKey: "fallback",
    fetchImpl: async (url, options) => {
      calls.push([url.hostname, options.headers]);
      if (url.hostname === "graph.instagram.com") {
        return options.headers.Authorization === "Bearer working"
          ? new Response(JSON.stringify({ data: [{ id: "2", media_type: "VIDEO", media_product_type: "REELS", media_url: "https://cdn.example.com/2.mp4" }] }))
          : new Response("", { status: 401 });
      }
      return new Response(JSON.stringify({ reels: [reel] }));
    },
  });
  assert.equal((await load({ metaAccessToken: "expired" }))[0].id, "instagram-one");
  assert.equal((await load({ metaAccessToken: "expired" }))[0].id, "instagram-one");
  assert.equal((await load({ metaAccessToken: "working" }))[0].id, "instagram-2");
  assert.deepEqual(calls.map(call => call[0]), ["graph.instagram.com", "api.instagapi.com", "graph.instagram.com"]);
});

test("Meta failures do not expose token details", async () => {
  const load = createInstagramReelsLoader({
    metaAccessToken: "secret",
    fetchImpl: async () => { throw new Error("secret"); },
  });
  await assert.rejects(load(), error => !error.message.includes("secret"));
});

test("Meta token verification returns only validated account identity", async () => {
  const result = await checkMetaInstagramToken({
    metaAccessToken: "secret-token",
    metaAccountId: "1234567890123456789",
    fetchImpl: async (url, options) => {
      assert.equal(url.hostname, "graph.instagram.com");
      assert.match(url.pathname, /^\/v\d+\.0\/me$/);
      assert.equal(options.headers.Authorization, "Bearer secret-token");
      assert.equal(options.redirect, "error");
      return new Response(JSON.stringify({ data: [{ user_id: "1234567890123456789", username: "jumbotravels", access_token: "secret-token" }] }));
    },
  });
  assert.deepEqual(result, { ok: true, status: "connected", accountId: "1234567890123456789", username: "jumbotravels" });
});

test("Meta token verification distinguishes OAuth denial from upstream error", async () => {
  const check = fetchImpl => checkMetaInstagramToken({ metaAccessToken: "secret", fetchImpl });
  assert.deepEqual(await check(async () => new Response(JSON.stringify({ error: { code: 190, message: "secret" } }), { status: 400 })), { ok: false, status: "unauthorized" });
  assert.deepEqual(await check(async () => { throw new Error("secret"); }), { ok: false, status: "unavailable" });
  assert.deepEqual(await checkMetaInstagramToken({ metaAccessToken: "", fetchImpl: () => assert.fail("unexpected fetch") }), { ok: false, status: "not_configured" });
  assert.deepEqual(await checkMetaInstagramToken({
    metaAccessToken: "secret",
    metaAccountId: "11",
    fetchImpl: async () => new Response(JSON.stringify({ id: "22", username: "jumbotravels" })),
  }), { ok: false, status: "unauthorized" });
});

test("Meta refresh returns a valid new token with its expiry for server persistence", async () => {
  const result = await refreshMetaInstagramToken({
    metaAccessToken: "old-token",
    fetchImpl: async (url, options) => {
      assert.equal(url.origin, "https://graph.instagram.com");
      assert.equal(url.pathname, "/refresh_access_token");
      assert.equal(url.searchParams.get("grant_type"), "ig_refresh_token");
      assert.equal(url.searchParams.get("access_token"), "old-token");
      assert.equal(options.redirect, "error");
      return new Response(JSON.stringify({ access_token: "new-token", expires_in: 5184000 }));
    },
  });
  assert.deepEqual(result, { accessToken: "new-token", expiresIn: 5184000 });
});

test("Meta refresh errors are sanitized and malformed refresh responses rejected", async () => {
  await assert.rejects(refreshMetaInstagramToken({
    metaAccessToken: "old-token",
    fetchImpl: async () => { throw new Error("old-token"); },
  }), error => !error.message.includes("old-token"));
  await assert.rejects(refreshMetaInstagramToken({
    metaAccessToken: "old-token",
    fetchImpl: async () => new Response(JSON.stringify({ access_token: "new-token" })),
  }), /refresh failed/);
});
