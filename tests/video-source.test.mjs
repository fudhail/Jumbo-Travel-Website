import test from "node:test";
import assert from "node:assert/strict";
import { cleanDraft } from "../backend/server/content.mjs";
import { parsePublishedContent } from "../src/services/packages.ts";
import { getVideoSource } from "../src/utils/videoSource.ts";

const details = { title: "Island days", location: "Greece", subtitle: "A view worth the journey." };
const image = "https://images.example.test/greece.jpg";
const video = "https://videos.example.test/greece.mp4";
const reel = "https://www.instagram.com/reel/AbC123/?igsh=share";

test("Instagram stories publish with only a reel link and no cover upload", () => {
  const published = cleanDraft("videos", { ...details, sourceType: "instagram", instagramUrl: reel }, "new-story", true);
  assert.equal(published.poster, "");
  assert.equal(published.instagramUrl, reel);
  assert.deepEqual(parsePublishedContent({ packages: [], videos: [published] }).videos, [published]);
  assert.throws(() => cleanDraft("videos", { ...details, sourceType: "instagram", instagramUrl: "https://www.instagram.com/jumbotravels/" }, "new-story", true));
});

test("image and uploaded video modes keep only their own source", () => {
  const photo = cleanDraft("videos", { ...details, sourceType: "image", poster: image, src: video, instagramUrl: reel }, "photo", true);
  assert.equal(photo.src, undefined);
  assert.equal(photo.instagramUrl, undefined);
  assert.equal(getVideoSource(photo), "image");
  const uploaded = cleanDraft("videos", { ...details, sourceType: "upload", poster: image, src: video, instagramUrl: reel }, "video", true);
  assert.equal(uploaded.instagramUrl, undefined);
  assert.equal(uploaded.src, video);
  assert.deepEqual(parsePublishedContent({ packages: [], videos: [photo, uploaded] }).videos, [photo, uploaded]);
});

test("publication checks the selected source while incomplete drafts remain editable", () => {
  assert.doesNotThrow(() => cleanDraft("videos", { sourceType: "upload" }, "draft"));
  assert.throws(() => cleanDraft("videos", { ...details, sourceType: "upload", poster: image }, "draft", true));
  assert.throws(() => cleanDraft("videos", { ...details, sourceType: "image" }, "draft", true));
  assert.throws(() => cleanDraft("videos", { ...details, sourceType: "unknown" }, "draft"));
  assert.equal(getVideoSource({ instagramUrl: reel }), "instagram");
  assert.equal(getVideoSource({ src: video }), "upload");
  assert.equal(getVideoSource({}), "image");
});
