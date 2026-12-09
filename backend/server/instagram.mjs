import { getInstagramEmbed } from "../../src/utils/instagram.ts";

const cacheDurationMs = 15 * 60 * 1000;

function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function extractReels(payload) {
  if (!isRecord(payload)) return null;
  const candidates = [
    payload.reels,
    payload.items,
    payload.data,
    payload.result,
    payload.data?.reels,
    payload.data?.items,
    payload.result?.reels,
    payload.result?.items,
  ];
  return candidates.find(Array.isArray) ?? null;
}

function safeHttpsUrl(value) {
  if (typeof value !== "string" || /[\u0000-\u0020\\]/.test(value)) return "";
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && !url.port ? value : "";
  } catch {
    return "";
  }
}

function captionText(value) {
  if (typeof value === "string") return value.trim();
  if (isRecord(value) && typeof value.text === "string") return value.text.trim();
  return "";
}

function normalizeReels(records) {
  return records.flatMap((record, index) => {
    if (!isRecord(record)) return [];
    const src = safeHttpsUrl(record.video_url ?? record.videoUrl);
    if (!src) return [];

    const code = record.code ?? record.shortcode;
    const rawId = record.id ?? record.pk ?? code;
    const id = typeof rawId === "string" || typeof rawId === "number"
      ? String(rawId).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80)
      : "";
    const instagramUrl = safeHttpsUrl(record.permalink ?? record.url) ||
      (typeof code === "string" && /^[A-Za-z0-9_-]+$/.test(code)
        ? `https://www.instagram.com/reel/${code}/`
        : "");
    const caption = captionText(record.caption ?? record.caption_text ?? record.accessibility_caption);
    const captionLines = caption.split(/\r?\n/).filter(Boolean);
    const title = captionLines.shift()?.slice(0, 120) || "A moment from Jumbo Travel";

    return [{
      sourceType: "upload",
      id: `instagram-${id || index + 1}`,
      title,
      location: "Jumbo Travel",
      subtitle: captionLines.join("\n").slice(0, 400),
      poster: safeHttpsUrl(record.thumbnail_url ?? record.thumbnailUrl ?? record.display_url),
      src,
      ...(instagramUrl && getInstagramEmbed(instagramUrl) ? { instagramUrl } : {}),
    }];
  });
}

export function createInstagramReelsLoader({
  apiKey,
  username = "jumbotravels",
  fetchImpl = fetch,
  now = Date.now,
  ttlMs = cacheDurationMs,
}) {
  let cachedReels = [];
  let cacheUntil = 0;
  let hasCache = false;
  let inFlight = null;
  let retryAt = 0;

  return async function loadInstagramReels() {
    if (!apiKey) return [];
    if (hasCache && now() < cacheUntil) return cachedReels;
    if (now() < retryAt) {
      if (hasCache) return cachedReels;
      throw Object.assign(new Error("Instagram reels are cooling down after an upstream failure."), {
        suppressLog: true,
        retryAfterSeconds: Math.max(1, Math.ceil((retryAt - now()) / 1000)),
      });
    }
    if (inFlight) return inFlight;

    inFlight = (async () => {
      const endpoint = new URL("https://api.instagapi.com/api/user/reels");
      endpoint.searchParams.set("username_or_id", username);
      endpoint.searchParams.set("count", "6");
      let cooldownMs = 60 * 1000;
      try {
        const response = await fetchImpl(endpoint, {
          headers: { Accept: "application/json", "X-Api-Key": apiKey },
          signal: AbortSignal.timeout(20000),
        });
        if (!response.ok) {
          if (response.status === 429) {
            const header = response.headers?.get("retry-after");
            const seconds = header && /^\d+(?:\.\d+)?$/.test(header.trim()) ? Number(header) : NaN;
            const retryDelay = Number.isFinite(seconds) ? seconds * 1000 : header ? Date.parse(header) - now() : 0;
            cooldownMs = Math.max(cacheDurationMs, Number.isFinite(retryDelay) ? retryDelay : 0);
          }
          throw new Error(`InstaGapi returned HTTP ${response.status}.`);
        }
        const records = extractReels(await response.json());
        if (!records) throw new Error("InstaGapi returned an unsupported reels response.");
        cachedReels = normalizeReels(records).slice(0, 6);
        hasCache = true;
        retryAt = 0;
        cacheUntil = now() + ttlMs;
        return cachedReels;
      } catch (error) {
        retryAt = now() + cooldownMs;
        if (hasCache) return cachedReels;
        if (error instanceof Error) error.retryAfterSeconds = Math.ceil(cooldownMs / 1000);
        throw error;
      }
    })();
    try {
      return await inFlight;
    } finally {
      inFlight = null;
    }
  };
}
