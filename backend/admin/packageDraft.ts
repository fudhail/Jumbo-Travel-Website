import type { TravelPackage } from "../../src/types/travel.ts";

export function preparePackageDraft(fields: Omit<TravelPackage, "id">) {
  return {
    ...fields,
    badge: fields.badge.trim() || fields.category.trim() || "Holiday package",
    context: fields.context.trim() || "Contact our team to plan your travel dates and itinerary.",
    inclusions: fields.inclusions?.map(value => value.trim()).filter(Boolean),
  };
}
