import type { TravelDestination, TravelFilm, TravelPackage } from "../types/travel";
import { getVideoSource, isVideoSource } from "../utils/videoSource.ts";
import { getInstagramEmbed } from "../utils/instagram.ts";

export type PublishedContent = {
  packages: TravelPackage[];
  videos: TravelFilm[];
  destinations: TravelDestination[];
};

export type CategorySettings = {
  categories: string[];
  images: Record<string, string>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isText(value: unknown, required = true): value is string | undefined {
  return typeof value === "string" && (required ? value.trim().length > 0 : true);
}

function isSafeMediaUrl(
  value: unknown,
  localExtensions: RegExp,
  httpsExtensions?: RegExp,
): value is string {
  if (typeof value !== "string") return false;
  if (value.startsWith("/media/")) {
    return /^\/media\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(?:jpg|png|webp|mp4|vtt)$/.test(value) &&
      localExtensions.test(value);
  }

  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && !url.port &&
      (!httpsExtensions || httpsExtensions.test(url.pathname));
  } catch {
    return false;
  }
}

function isSafeCategoryImage(value: unknown): value is string {
  return typeof value === "string" &&
    (/^\/images\/hero\/[a-z0-9-]+\.(?:jpg|png|webp)$/i.test(value) ||
      isSafeMediaUrl(value, /\.(?:jpg|png|webp)$/i));
}

function isInstagramPermalink(value: string): boolean {
  return Boolean(getInstagramEmbed(value));
}

function validPackage(value: unknown): value is TravelPackage {
  if (!isRecord(value)) return false;
  const strings = ["id", "title", "destination", "category", "duration", "badge", "description", "context"];
  if (!strings.every((key) => isText(value[key]))) return false;
  if (!isSafeMediaUrl(value.image, /\.(?:jpg|png|webp)$/i)) return false;
  if (value.price !== undefined && !isText(value.price, false)) return false;
  if (value.variants !== undefined && !isText(value.variants, false)) return false;
  return value.inclusions === undefined ||
    (Array.isArray(value.inclusions) && value.inclusions.every((item) => isText(item)));
}

function validFilm(value: unknown): value is TravelFilm {
  if (!isRecord(value)) return false;
  if (!["id", "title", "location", "subtitle"].every((key) => isText(value[key]))) return false;
  if (value.sourceType !== undefined && !isVideoSource(value.sourceType)) return false;
  if (value.src !== undefined && value.src !== "" && !isSafeMediaUrl(value.src, /\.mp4$/i, /\.mp4$/i)) return false;
  if (value.captions !== undefined && value.captions !== "" && !isSafeMediaUrl(value.captions, /\.vtt$/i)) return false;
  if (value.instagramUrl !== undefined && value.instagramUrl !== "" &&
      (!isText(value.instagramUrl) || !isInstagramPermalink(value.instagramUrl))) return false;
  const mode = getVideoSource({
    sourceType: isVideoSource(value.sourceType) ? value.sourceType : undefined,
    instagramUrl: typeof value.instagramUrl === "string" ? value.instagramUrl : undefined,
    src: typeof value.src === "string" ? value.src : undefined,
  });
  if (!(mode === "instagram" && value.poster === "") && !isSafeMediaUrl(value.poster, /\.(?:jpg|png|webp)$/i)) return false;
  if (mode === "instagram" && !value.instagramUrl) return false;
  if (mode === "upload" && !value.src) return false;
  if (value.sourceType === "image" && (value.instagramUrl || value.src)) return false;
  return true;
}

function validDestination(value: unknown): value is TravelDestination {
  return isRecord(value) && ["id", "name", "country", "description", "packageId"].every(key => isText(value[key])) &&
    isSafeMediaUrl(value.image, /\.(?:jpg|png|webp)$/i);
}

export function parsePublishedContent(value: unknown): PublishedContent {
  if (!isRecord(value) || !Array.isArray(value.packages) || !Array.isArray(value.videos) ||
      !value.packages.every(validPackage) || !value.videos.every(validFilm) ||
      (value.destinations !== undefined && (!Array.isArray(value.destinations) || !value.destinations.every(validDestination)))) {
    throw new Error("The published travel content response is invalid.");
  }
  return { packages: value.packages, videos: value.videos, destinations: (value.destinations || []) as TravelDestination[] };
}

export async function loadContent(signal?: AbortSignal): Promise<PublishedContent> {
  const response = await fetch("/api/content", {
    headers: { Accept: "application/json" },
    signal,
  });
  if (!response.ok) throw new Error(`Travel content request failed (${response.status}).`);
  return parsePublishedContent(await response.json());
}

export function parseCategories(value: unknown): string[] {
  if (!isRecord(value) || !Array.isArray(value.categories)) {
    throw new Error("The published categories response is invalid.");
  }
  return value.categories
    .filter((item): item is string => typeof item === "string" && item.trim().length > 0 && item.trim().toLowerCase() !== "all")
    .map((item) => item.trim());
}

export function parseCategorySettings(value: unknown): CategorySettings {
  const categories = parseCategories(value);
  if (!isRecord(value) || !isRecord(value.images)) return { categories, images: {} };
  const categoryNames = new Map(categories.map((name) => [name.toLowerCase(), name]));
  const images: [string, string][] = [];
  for (const [name, image] of Object.entries(value.images)) {
    const category = categoryNames.get(name.trim().toLowerCase());
    if (category && isSafeCategoryImage(image)) images.push([category, image]);
  }
  return { categories, images: Object.fromEntries(images) };
}

export async function loadCategories(signal?: AbortSignal): Promise<string[]> {
  const response = await fetch("/api/categories", {
    headers: { Accept: "application/json" },
    signal,
  });
  if (!response.ok) throw new Error(`Travel categories request failed (${response.status}).`);
  return parseCategories(await response.json());
}

export async function loadCategorySettings(signal?: AbortSignal): Promise<CategorySettings> {
  const response = await fetch("/api/categories", {
    headers: { Accept: "application/json" },
    signal,
  });
  if (!response.ok) throw new Error(`Travel categories request failed (${response.status}).`);
  return parseCategorySettings(await response.json());
}
