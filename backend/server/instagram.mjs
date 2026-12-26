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

function createProviderLoader({
  apiKey,
  username = "jumbotravels",
  metaAccessToken,
  metaApiVersion,
  metaAccountId,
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
    if (!apiKey && !metaAccessToken) return [];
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
      const provider = metaAccessToken ? "Meta Instagram" : "InstaGapi";
      let cooldownMs = 60 * 1000;
      try {
        if (metaAccessToken) {
          cachedReels = await fetchMetaReels({ fetchImpl, token: metaAccessToken, version: metaApiVersion, accountId: metaAccountId });
          hasCache = true;
          retryAt = 0;
          cacheUntil = now() + ttlMs;
          return cachedReels;
        }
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
        if (metaAccessToken) throw Object.assign(new Error(provider + " reels request failed."), { retryAfterSeconds: Math.ceil(cooldownMs / 1000) });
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


function metaEndpoint(version, path) {
  const apiVersion = typeof version === "string" && /^v\d+\.0$/.test(version) ? version : "v27.0";
  return new URL("https://graph.instagram.com/" + apiVersion + "/" + path);
}

function metaRequestOptions(token, signal = AbortSignal.timeout(20000)) {
  return {
    headers: { Accept: "application/json", Authorization: "Bearer " + token },
    redirect: "error",
    signal,
  };
}

async function fetchMetaReels({ fetchImpl, token, version, accountId }) {
  const endpoint = metaEndpoint(version, (/^\d+$/.test(accountId ?? "") ? accountId : "me") + "/media");
  endpoint.searchParams.set("fields", "id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink");
  endpoint.searchParams.set("limit", "50");
  const reels = [];
  for (let page = 0; page < 5; page++) {
    const response = await fetchImpl(endpoint, metaRequestOptions(token));
    if (!response.ok) throw new Error("Meta Instagram returned an unsuccessful response.");
    const payload = await response.json();
    if (!Array.isArray(payload?.data)) throw new Error("Meta Instagram returned an unsupported response.");
    const records = payload.data.filter(record => record?.media_type === "VIDEO" && record.media_product_type === "REELS");
    reels.push(...normalizeReels(records.map(record => ({ ...record, video_url: record.media_url }))));
    if (reels.length >= 6 || !payload.paging?.next) break;
    const after = payload.paging?.cursors?.after;
    if (typeof after !== "string" || !after || endpoint.searchParams.get("after") === after) break;
    endpoint.searchParams.set("after", after);
  }
  return reels.slice(0, 6);
}

export function createInstagramReelsLoader({
  apiKey,
  username = "jumbotravels",
  metaAccessToken,
  metaApiVersion,
  metaAccountId,
  fetchImpl = fetch,
  now = Date.now,
  ttlMs = cacheDurationMs,
}) {
  let metaSettings, fallbackSettings, loadMeta, loadFallback;
  return async function loadInstagramReels(settings = {}) {
    const effective = { apiKey, username, metaAccessToken, metaApiVersion, metaAccountId, ...settings };
    const nextMeta = JSON.stringify([effective.metaAccessToken, effective.metaApiVersion, effective.metaAccountId]);
    const nextFallback = JSON.stringify([effective.apiKey, effective.username]);
    if (nextMeta !== metaSettings) {
      metaSettings = nextMeta;
      loadMeta = createProviderLoader({ metaAccessToken: effective.metaAccessToken, metaApiVersion: effective.metaApiVersion, metaAccountId: effective.metaAccountId, fetchImpl, now, ttlMs });
    }
    if (nextFallback !== fallbackSettings) {
      fallbackSettings = nextFallback;
      loadFallback = createProviderLoader({ apiKey: effective.apiKey, username: effective.username, fetchImpl, now, ttlMs });
    }
    const meta = loadMeta;
    const fallback = loadFallback;
    if (effective.metaAccessToken) {
      try {
        const reels = await meta();
        if (reels.length || !effective.apiKey) return reels;
      } catch (error) {
        if (!effective.apiKey) throw error;
      }
    }
    return fallback();
  };
}



export async function checkMetaInstagramToken({
  metaAccessToken,
  metaApiVersion,
  metaAccountId,
  fetchImpl = fetch,
}) {
  if (!metaAccessToken) return { ok: false, status: "not_configured" };
  const endpoint = metaEndpoint(metaApiVersion, "me");
  endpoint.searchParams.set("fields", "id,user_id,username");
  try {
    const response = await fetchImpl(endpoint, metaRequestOptions(metaAccessToken));
    const payload = await response.json().catch(() => null);
    if (!response.ok || payload?.error) {
      const unauthorized = [401, 403].includes(response.status) || [10, 190, 200].includes(payload?.error?.code);
      return { ok: false, status: unauthorized ? "unauthorized" : "unavailable" };
    }
    const account = Array.isArray(payload?.data) ? payload.data[0] : payload;
    const accountId = account?.user_id ?? account?.id;
    const username = account?.username;
    if (typeof accountId !== "string" || !/^\d{1,40}$/.test(accountId) ||
        typeof username !== "string" || !/^[A-Za-z0-9._]{1,30}$/.test(username)) {
      return { ok: false, status: "unavailable" };
    }
    if (metaAccountId && metaAccountId !== accountId && metaAccountId !== account.id) {
      return { ok: false, status: "unauthorized" };
    }
    return { ok: true, status: "connected", username, accountId };
  } catch {
    return { ok: false, status: "unavailable" };
  }
}

export async function refreshMetaInstagramToken({ metaAccessToken, fetchImpl = fetch }) {
  if (!metaAccessToken) throw new Error("A Meta Instagram access token is required.");
  const endpoint = new URL("https://graph.instagram.com/refresh_access_token");
  endpoint.searchParams.set("grant_type", "ig_refresh_token");
  endpoint.searchParams.set("access_token", metaAccessToken);
  let payload;
  try {
    const response = await fetchImpl(endpoint, {
      headers: { Accept: "application/json" },
      redirect: "error",
      signal: AbortSignal.timeout(20000),
    });
    if (response.ok) payload = await response.json();
  } catch {
    // Keep request URLs, tokens, and upstream messages out of logs and responses.
  }
  const accessToken = payload?.access_token;
  const expiresIn = payload?.expires_in;
  if (typeof accessToken !== "string" || !accessToken || accessToken.length > 4096 ||
      /[\u0000-\u0020\u007f]/.test(accessToken) || !Number.isSafeInteger(expiresIn) || expiresIn <= 0) {
    throw new Error("Meta Instagram token refresh failed. The token must be valid and at least 24 hours old.");
  }
  return { accessToken, expiresIn };
}
