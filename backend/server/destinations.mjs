import { destinations } from "../../src/data/destinations.ts";
import { entryId, validateAsset } from "./content.mjs";
import { HttpError, requireObject } from "./http.mjs";

const limits = { name: 160, country: 160, image: 2048, description: 400, packageId: 80 };

export function cleanDestination(input, id, publishing = false) {
  const source = requireObject(input);
  for (const field of Object.keys(source)) {
    if (field !== "id" && !Object.hasOwn(limits, field)) {
      throw new HttpError(400, `Unknown destination field: ${field}.`);
    }
  }
  const draft = { id };
  for (const [field, max] of Object.entries(limits)) {
    const value = Object.hasOwn(source, field) ? source[field] : "";
    if (typeof value !== "string" || value.length > max || value.includes("\u0000")) {
      throw new HttpError(400, `${field} must be text up to ${max} characters.`);
    }
    draft[field] = value.trim();
    if (publishing && !draft[field]) throw new HttpError(400, `${field} is required to publish.`);
  }
  if (draft.packageId && !entryId.test(draft.packageId)) {
    throw new HttpError(400, "Select a valid travel package.");
  }
  if (draft.image) validateAsset(draft.image, "image", "image");
  return draft;
}

export function seedDestinations(store) {
  store.seedDestinations(() => destinations.map((entry) => cleanDestination(entry, entry.id, true)));
}
