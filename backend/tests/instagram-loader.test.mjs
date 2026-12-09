import assert from "node:assert/strict";
import test from "node:test";
import { createInstagramReelsLoader } from "../server/instagram.mjs";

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
