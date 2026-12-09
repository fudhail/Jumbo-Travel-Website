import { CATEGORY_HERO_IMAGES } from "../data/categoryHeroImages.ts";
import { images } from "../data/images.ts";
import type { TravelPackage } from "../types/travel.ts";

// Choose imagery from the content being offered, not from a rotating stock-photo list.
const defaults: Record<string, { packageId: string; image: string }> = {
  "winter escapes": { packageId: "georgia", image: images.georgia },
  family: { packageId: "disney", image: images.disney },
  beach: { packageId: "sri-lanka", image: images.sriLanka },
  "city breaks": { packageId: "istanbul", image: images.istanbul },
  cruises: { packageId: "cruise", image: images.cruise },
};

// Presentation-only replacements: uploaded/staff-selected photographs pass through.
export function designSevenPhoto(image: string): string {
  const scenic: Record<string, string> = {
    [images.georgia]: "/images/design7/winter.webp",
    [images.istanbul]: "/images/design7/city.webp",
    [images.greece]: "/images/design7/beach.webp",
    [images.sriLanka]: "/images/design7/sri-lanka.webp",
    [images.disney]: "/images/design7/family.webp",
    [images.cruise]: "/images/design7/cruise.webp",
  };
  if (scenic[image]) return scenic[image];
  try {
    const candidate = new URL(image);
    if (candidate.hostname !== "images.unsplash.com") return image;
    // Published seed data uses a smaller width/quality than frontend defaults.
    // Match the photo identity, preserving all unrelated staff-selected images.
    const seed = Object.keys(scenic).find(value => new URL(value).pathname === candidate.pathname);
    return seed ? scenic[seed] : image;
  } catch {
    return image;
  }
}

export function categoryHeroImage(category: string, packages: TravelPackage[], configured: Record<string, string>): string {
  const key = category.trim().toLowerCase();
  const custom = Object.entries(configured).find(([name, image]) => name.trim().toLowerCase() === key && image.trim());
  if (custom) return custom[1];
  if (CATEGORY_HERO_IMAGES[key]) return CATEGORY_HERO_IMAGES[key].backdrop;
  const matching = packages.filter(item => item.category.trim().toLowerCase() === key);
  const preferred = matching.find(item => item.id === defaults[key]?.packageId);
  return designSevenPhoto(preferred?.image || matching[0]?.image || defaults[key]?.image || "/images/hero/coastal-journey.webp");
}

export function sizedCategoryPhoto(image: string, width: number): string {
  try {
    const url = new URL(image);
    if (url.hostname !== "images.unsplash.com") return image;
    url.searchParams.set("w", String(width));
    url.searchParams.set("q", "82");
    return url.href;
  } catch {
    return image;
  }
}
