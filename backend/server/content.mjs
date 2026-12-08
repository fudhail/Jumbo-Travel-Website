import { categories as defaultFilterOrder, seedPackages } from "../../src/data/packages.ts";
import { films, legacyFilms } from "../../src/data/films.ts";

export const defaultCategories = defaultFilterOrder.filter((item) => item.toLowerCase() !== "all");
import { getInstagramEmbed } from "../../src/utils/instagram.ts";
import { getVideoSource, isVideoSource } from "../../src/utils/videoSource.ts";
import { HttpError, requireObject } from "./http.mjs";

const packageFields = {
  title: { required: true, length: 160 },
  destination: { required: true, length: 160 },
  category: { required: true, length: 100 },
  duration: { required: true, length: 100 },
  image: { required: true, length: 2048, asset: "image" },
  badge: { required: true, length: 100 },
  price: { length: 160 },
  description: { required: true, length: 4000 },
  inclusions: { list: true, length: 240 },
  variants: { length: 2000 },
  context: { required: true, length: 2000 },
};

const videoFields = {
  sourceType: { length: 20 },
  title: { required: true, length: 160 },
  location: { required: true, length: 160 },
  subtitle: { required: true, length: 400 },
  poster: { length: 2048, asset: "image" },
  src: { length: 2048, asset: "video" },
  instagramUrl: { length: 2048, asset: "instagram" },
  captions: { length: 2048, asset: "captions" },
};

const assets = {
  image: /\.(?:jpg|png|webp)$/,
  video: /\.mp4$/,
};

const remoteExtensions = {
  video: /\.mp4$/i,
  captions: /\.vtt$/i,
};

export const mediaName = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(?:jpg|png|webp|mp4)$/;
export const entryId = /^[a-z0-9][a-z0-9-]{0,79}$/;

export function validateAsset(value, type, field) {
  if (value.startsWith("/media/") && mediaName.test(value.slice(7)) && assets[type]?.test(value)) return;
  try {
    const parsed = new URL(value);
    const extension = remoteExtensions[type];
    if (value.startsWith("https://") && parsed.protocol === "https:" && !parsed.username && !parsed.password
        && !parsed.port && !/[\\\x00-\x20\x7f]/.test(value) && (!extension || extension.test(parsed.pathname))) {
      if (type !== "instagram" || getInstagramEmbed(value)) return;
    }
  } catch {
    // A malformed URL uses the same validation error as an unsupported URL.
  }
  if (type === "instagram") throw new HttpError(400, "instagramUrl must be an HTTPS Instagram post or reel URL.");
  if (type === "video") throw new HttpError(400, "src must be an HTTPS .mp4 URL or an uploaded MP4.");
  if (type === "captions") throw new HttpError(400, "captions must be an HTTPS .vtt URL.");
  const location = assets[type] ? "an HTTPS URL or a matching uploaded media URL" : "an HTTPS URL";
  throw new HttpError(400, `${field} must be ${location}.`);
}

function cleanText(value, field, length) {
  if (typeof value !== "string" || value.length > length || value.includes("\u0000")) {
    throw new HttpError(400, `${field} must be text up to ${length} characters.`);
  }
  return value.trim();
}

export function cleanDraft(kind, input, id, publishing = false) {
  const source = requireObject(input);
  const fields = kind === "packages" ? packageFields : videoFields;
  for (const key of Object.keys(source)) {
    if (key !== "id" && !Object.hasOwn(fields, key)) throw new HttpError(400, `Unknown content field: ${key}.`);
  }

  const draft = { id };
  for (const [field, rule] of Object.entries(fields)) {
    const value = source[field];
    if (rule.list) {
      if (value === undefined) continue;
      if (!Array.isArray(value) || value.length > 40) {
        throw new HttpError(400, `${field} must be a list of up to 40 items.`);
      }
      const items = value.map((item) => cleanText(item, field, rule.length)).filter(Boolean);
      if (items.length) draft[field] = items;
      continue;
    }

    const cleaned = value === undefined ? "" : cleanText(value, field, rule.length);
    if (publishing && rule.required && !cleaned) {
      throw new HttpError(400, `${field} is required to publish.`);
    }
    if (field === "category" && cleaned.toLowerCase() === "all") {
      throw new HttpError(400, "Use a specific package category. All is reserved for the public filter.");
    }
    if (cleaned && rule.asset) validateAsset(cleaned, rule.asset, field);
    if (cleaned || rule.required) draft[field] = cleaned;
  }
  if (kind === "videos") {
    if (draft.sourceType && !isVideoSource(draft.sourceType)) {
      throw new HttpError(400, "Choose Instagram, uploaded video, or image as the content source.");
    }
    const mode = getVideoSource(draft);
    if (draft.sourceType) {
      if (mode !== "instagram") delete draft.instagramUrl;
      if (mode !== "upload") { delete draft.src; delete draft.captions; }
    }
    draft.poster ??= "";
    if (publishing) {
      if (mode === "instagram" && !getInstagramEmbed(draft.instagramUrl)) {
        throw new HttpError(400, "Add an individual Instagram reel or post link before publishing.");
      }
      if (mode === "upload" && !draft.src) throw new HttpError(400, "Upload an MP4 or add its HTTPS URL before publishing.");
      if (mode !== "instagram" && !draft.poster) throw new HttpError(400, "Add an image before publishing.");
    }
  }
  return draft;
}

export function seedContent(store) {
  store.seed(() => ({
    packages: seedPackages.map(({ id, ...fields }) => cleanDraft("packages", fields, id, true)),
    videos: films.map(({ id, ...fields }) => cleanDraft("videos", fields, id, true)),
  }));
  store.seedAdditionalPackages(seedPackages.slice(6).map(({ id, ...fields }) => cleanDraft("packages", fields, id, true)));
  store.replaceDefaultVideos(legacyFilms.map(({ id, ...fields }) => cleanDraft("videos", fields, id, true)),
    films.map(({ id, ...fields }) => cleanDraft("videos", fields, id, true)));
}

export function requireRevision(value) {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new HttpError(400, "A valid revision is required.");
  }
  return value;
}

export function requireOrder(value) {
  if (!Array.isArray(value) || value.some((id) => typeof id !== "string" || !entryId.test(id))
      || new Set(value).size !== value.length) {
    throw new HttpError(400, "ids must be a list of unique content IDs.");
  }
  return value;
}

export function cleanCategories(value) {
  if (!Array.isArray(value) || value.length < 1 || value.length > 20) {
    throw new HttpError(400, "Choose between 1 and 20 holiday categories.");
  }
  const seen = new Set();
  const list = [];
  for (const item of value) {
    const cleaned = cleanText(item, "categories", 60);
    if (!cleaned) throw new HttpError(400, "Category names cannot be blank.");
    const normalized = cleaned.toLowerCase();
    if (normalized === "all") {
      throw new HttpError(400, "All is reserved for the public filter bar.");
    }
    if (seen.has(normalized)) {
      throw new HttpError(400, `Duplicate category: ${cleaned}.`);
    }
    seen.add(normalized);
    list.push(cleaned);
  }
  return list;
}

export function cleanCategoryImages(value, categories) {
  const source = requireObject(value);
  const categoryNames = new Map(categories.map((name) => [name.toLowerCase(), name]));
  const seen = new Set();
  const images = [];
  for (const [rawName, rawUrl] of Object.entries(source)) {
    const name = cleanText(rawName, "category image name", 60);
    const category = categoryNames.get(name.toLowerCase());
    if (!category) throw new HttpError(400, `Category image does not match a configured category: ${name}.`);
    if (seen.has(category)) throw new HttpError(400, `Duplicate category image: ${name}.`);
    seen.add(category);
    const url = cleanText(rawUrl, `image for ${category}`, 2048);
    if (!url) continue;
    if (!/^\/images\/hero\/[a-z0-9-]+\.(?:jpg|png|webp)$/i.test(url)) {
      validateAsset(url, "image", `image for ${category}`);
    }
    images.push([category, url]);
  }
  return Object.fromEntries(images);
}
