import test from "node:test";
import assert from "node:assert/strict";
import { parseCategories, parseCategorySettings, parsePublishedContent } from "../src/services/packages.ts";
import { getDefaultCategoryHeroImage } from "../src/data/categoryHeroImages.ts";
import { seedPackages } from "../src/data/packages.ts";
import { films } from "../src/data/films.ts";
import { destinations } from "../src/data/destinations.ts";

const validPackage = {
  id: "georgia", title: "Georgia Winter Escape", destination: "Georgia",
  category: "Winter escapes", duration: "3 nights / 4 days",
  image: "/media/12345678-1234-1234-1234-123456789abc.jpg",
  badge: "Winter escape", description: "A snowy escape.", context: "Contact our team.",
  inclusions: ["Accommodation"],
};

const validFilm = {
  id: "film-1", title: "Winter, wonderfully.", location: "Georgia",
  subtitle: "Mountain air.", poster: "https://cdn.example.test/georgia.jpg",
  src: "/media/12345678-1234-1234-1234-123456789abc.mp4",
  captions: "/media/12345678-1234-1234-1234-123456789abc.vtt",
  instagramUrl: "https://www.instagram.com/reel/AbC_123/?igsh=abc123",
};

test("published content accepts API media and official Instagram links", () => {
  assert.deepEqual(parsePublishedContent({ packages: [validPackage], videos: [validFilm] }), {
    packages: [validPackage], videos: [validFilm], destinations: [],
  });
});

test("published content accepts empty snapshots and rejects unsafe URLs", () => {
  assert.deepEqual(parsePublishedContent({ packages: [], videos: [], destinations: [] }), { packages: [], videos: [], destinations: [] });
  assert.throws(() => parsePublishedContent({
    packages: [{ ...validPackage, image: "javascript:alert(1)" }], videos: [],
  }));
  assert.throws(() => parsePublishedContent({
    packages: [], videos: [{ ...validFilm, instagramUrl: "https://instagram.com/accounts/login/" }],
  }));
  assert.throws(() => parsePublishedContent({
    packages: [], videos: [{ ...validFilm, src: "http://cdn.example.test/film.mp4" }],
  }));
  assert.throws(() => parsePublishedContent({
    packages: [{ ...validPackage, image: "/media/not-a-uuid.jpg" }], videos: [],
  }));
  assert.throws(() => parsePublishedContent({
    packages: [], videos: [], destinations: [{ ...destinations[0], image: "javascript:alert(1)" }],
  }));
  assert.throws(() => parsePublishedContent({
    packages: [], videos: [], destinations: [{ ...destinations[0], packageId: 1 }],
  }));
});

test("published API accepts the backend's current seed snapshots", () => {
  assert.deepEqual(parsePublishedContent({ packages: seedPackages, videos: films, destinations }), {
    packages: seedPackages,
    videos: films,
    destinations,
  });
});

test("published categories reject invalid shapes and reserved All filter", () => {
  assert.deepEqual(parseCategories({ categories: [" Beach ", "All", "", "Family"] }), ["Beach", "Family"]);
  assert.throws(() => parseCategories({ categories: "Beach" }));
});

test("category settings retain only safe images for configured categories", () => {
  assert.deepEqual(parseCategorySettings({
    categories: ["Beach", "All"],
    images: {
      Beach: "/images/hero/aerial-island.webp",
      Unknown: "https://cdn.example.test/unknown.jpg",
      Family: "javascript:alert(1)",
    },
  }), {
    categories: ["Beach"],
    images: { Beach: "/images/hero/aerial-island.webp" },
  });
  assert.throws(() => parseCategorySettings({ categories: "Beach", images: {} }));
});

test("category hero defaults match existing imagery and package fallbacks", () => {
  assert.equal(getDefaultCategoryHeroImage("Beach", 0), "/images/hero/aerial-island.webp");
  assert.equal(
    getDefaultCategoryHeroImage("Custom holiday", 0, "/media/12345678-1234-1234-1234-123456789abc.jpg"),
    "/media/12345678-1234-1234-1234-123456789abc.jpg",
  );
  assert.equal(getDefaultCategoryHeroImage("Custom holiday", 0), "/images/hero/aerial-island.webp");
});
