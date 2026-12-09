import assert from "node:assert/strict";
import { test } from "node:test";
import { categoryHeroImage, sizedCategoryPhoto, designSevenPhoto } from "../src/utils/categoryHeroSelection.ts";
import { seedPackages } from "../src/data/packages.ts";
import { images } from "../src/data/images.ts";

test("default category photos show the actual subject offered instead of unrelated scenery", () => {
  assert.equal(categoryHeroImage("Winter escapes", seedPackages, {}), designSevenPhoto(images.georgia));
  assert.equal(categoryHeroImage("Family", seedPackages, {}), designSevenPhoto(images.disney));
  // The first Beach package is a Sri Lanka rail photograph; use the matching coastal package.
  assert.equal(categoryHeroImage("Beach", seedPackages, {}), designSevenPhoto(images.greece));
  assert.equal(categoryHeroImage("City breaks", seedPackages, {}), designSevenPhoto(images.istanbul));
  assert.equal(categoryHeroImage("Cruises", seedPackages, {}), designSevenPhoto(images.cruise));
});

test("staff images override defaults and custom categories follow their own package", () => {
  assert.equal(categoryHeroImage("Beach", seedPackages, { " beach ": "/media/our-coast.jpg" }), "/media/our-coast.jpg");
  const safari = { ...seedPackages[0], id: "safari", category: "Safari", image: "/media/safari.jpg" };
  assert.equal(categoryHeroImage("Safari", [...seedPackages, safari], {}), safari.image);
});

test("a preferred package reassigned to another category cannot leak into the old category", () => {
  const moved = { ...seedPackages.find(item => item.id === "istanbul"), category: "Beach", image: "/media/reassigned.jpg" };
  const replacement = { ...seedPackages[0], id: "new-city", category: "City breaks", image: "/media/new-city.jpg" };
  assert.equal(categoryHeroImage("City breaks", [moved, replacement], {}), replacement.image);
  assert.equal(categoryHeroImage("New custom style", [], {}), "/images/hero/coastal-journey.webp");
});

test("responsive stock-photo sizing never rewrites staff upload paths or signed third-party URLs", () => {
  assert.equal(new URL(sizedCategoryPhoto(images.greece, 480)).searchParams.get("w"), "480");
  for (const image of ["/media/photo.webp", "https://example.com/trip.jpg?signature=original"]) {
    assert.equal(sizedCategoryPhoto(image, 480), image);
  }
});

test("published seed photos resolve to the scenic default despite different delivery sizes", () => {
  const published = new URL(images.georgia);
  published.searchParams.set("w", "1200");
  published.searchParams.set("q", "85");
  assert.equal(designSevenPhoto(published.href), "/images/design7/winter.webp");
  assert.equal(designSevenPhoto("/media/staff-trip.webp"), "/media/staff-trip.webp");
  const custom = "https://images.unsplash.com/photo-staff-selected?w=1200";
  assert.equal(designSevenPhoto(custom), custom);
});
