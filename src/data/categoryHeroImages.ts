import { images } from "./images.ts";

const sizedImage = (src: string, width: number) => {
  const url = new URL(src);
  url.searchParams.set("w", String(width));
  return url.href;
};
export const CATEGORY_HERO_IMAGES: Record<string, { backdrop: string; thumb: string }> = {
  deserts: { backdrop:"/images/hero/deserts.jpg", thumb:"/images/hero/deserts.jpg" },
  "winter escapes": { backdrop:"/images/hero/sunrise-ridge.webp", thumb:"/images/hero/sunrise-ridge-960.webp" },
  family: { backdrop:"/images/hero/alpine-valley.webp", thumb:"/images/hero/alpine-valley-960.webp" },
  beach: { backdrop:"/images/hero/aerial-island.webp", thumb:"/images/hero/aerial-island-960.webp" },
  "city breaks": { backdrop:"/images/hero/coastal-journey.webp", thumb:"/images/hero/coastal-journey-960.webp" },
  cruises: { backdrop:sizedImage(images.santorini,1800), thumb:sizedImage(images.santorini,960) },
};

export const FALLBACK_CATEGORY_HERO_IMAGES = [
  { backdrop: "/images/hero/aerial-island.webp", thumb: "/images/hero/aerial-island-960.webp" },
  { backdrop: "/images/hero/alpine-valley.webp", thumb: "/images/hero/alpine-valley-960.webp" },
  { backdrop: "/images/hero/sunrise-ridge.webp", thumb: "/images/hero/sunrise-ridge-960.webp" },
  { backdrop: "/images/hero/coastal-journey.webp", thumb: "/images/hero/coastal-journey-960.webp" },
];

export function getDefaultCategoryHeroImage(category: string, index: number, packageImage?: string): string {
  const preset = CATEGORY_HERO_IMAGES[category.trim().toLowerCase()];
  return preset?.backdrop || packageImage || FALLBACK_CATEGORY_HERO_IMAGES[index % FALLBACK_CATEGORY_HERO_IMAGES.length].backdrop;
}
