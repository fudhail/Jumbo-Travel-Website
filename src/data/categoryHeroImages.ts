export const CATEGORY_HERO_IMAGES: Record<string, { backdrop: string; thumb: string }> = {
  "winter escapes": { backdrop:"/images/design7/winter.webp", thumb:"/images/design7/winter.webp" },
  family: { backdrop:"/images/design7/family.webp", thumb:"/images/design7/family.webp" },
  beach: { backdrop:"/images/design7/sri-lanka.webp", thumb:"/images/design7/sri-lanka.webp" },
  "city breaks": { backdrop:"/images/design7/city.webp", thumb:"/images/design7/city.webp" },
  cruises: { backdrop:"/images/design7/cruise.webp", thumb:"/images/design7/cruise.webp" },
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
