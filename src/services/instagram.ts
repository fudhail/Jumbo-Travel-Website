import { getInstagramEmbed } from "../utils/instagram";
import { isVideoFeedMode } from "../utils/videoFeedMode";
import type { TravelFilm, VideoFeedMode } from "../types/travel";

export type InstagramFeed = {
  mode: VideoFeedMode;
  reels: TravelFilm[];
};

export class InstagramFeedError extends Error {
  constructor(message: string, readonly mode?: VideoFeedMode) {
    super(message);
    this.name = "InstagramFeedError";
  }
}
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isHttpsUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && !url.port;
  } catch {
    return false;
  }
}

function parseFeed(value: unknown): InstagramFeed {
  if (!isRecord(value) || !isVideoFeedMode(value.mode) || !Array.isArray(value.reels)) {
    throw new Error("The Instagram feed response is invalid.");
  }

  const reels = value.reels.map((reel): TravelFilm => {
    if (!isRecord(reel) || typeof reel.id !== "string" || typeof reel.title !== "string" ||
        typeof reel.location !== "string" || typeof reel.subtitle !== "string" ||
        !isHttpsUrl(reel.src) || (reel.poster !== "" && !isHttpsUrl(reel.poster)) ||
        (reel.instagramUrl !== undefined &&
          (typeof reel.instagramUrl !== "string" || !getInstagramEmbed(reel.instagramUrl)))) {
      throw new Error("The Instagram feed response contains an invalid reel.");
    }
    return {
      sourceType: "upload",
      id: reel.id,
      title: reel.title,
      location: reel.location,
      subtitle: reel.subtitle,
      poster: reel.poster,
      src: reel.src,
      ...(typeof reel.instagramUrl === "string" ? { instagramUrl: reel.instagramUrl } : {}),
    };
  });
  return { mode: value.mode, reels };
}

export async function loadInstagramFeed(signal?: AbortSignal): Promise<InstagramFeed> {
  const response = await fetch("/api/instagram/reels", {
    headers: { Accept: "application/json" },
    signal,
  });
  const value: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const mode = isRecord(value) && isVideoFeedMode(value.mode) ? value.mode : undefined;
    const message = isRecord(value) && typeof value.error === "string"
      ? value.error
      : `Instagram reels request failed (${response.status}).`;
    throw new InstagramFeedError(message, mode);
  }
  return parseFeed(value);
}
