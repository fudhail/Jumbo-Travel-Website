import type { VideoFeedMode } from "../types/travel";

export function isVideoFeedMode(value: unknown): value is VideoFeedMode {
  return value === "api" || value === "upload" || value === "both";
}
