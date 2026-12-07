import type { TravelFilm } from "../types/travel.ts";

export type VideoSource = "instagram" | "upload" | "image";

export function isVideoSource(value: unknown): value is VideoSource {
  return value === "instagram" || value === "upload" || value === "image";
}

export function getVideoSource(film: Pick<TravelFilm, "sourceType" | "instagramUrl" | "src">): VideoSource {
  if (isVideoSource(film.sourceType)) return film.sourceType;
  return film.instagramUrl ? "instagram" : film.src ? "upload" : "image";
}
