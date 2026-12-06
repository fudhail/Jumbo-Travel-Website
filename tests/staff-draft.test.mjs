import test from "node:test";
import assert from "node:assert/strict";
import { preparePackageDraft } from "../backend/admin/packageDraft.ts";
import { cleanDraft } from "../backend/server/content.mjs";

const basic = {
  title: "Island escape", destination: "Greece", category: "Beach", duration: "4 nights",
  image: "https://images.example.test/island.jpg", description: "Island days and coastal walks.", badge: "", context: "",
};

test("the simplified staff form can publish without opening extra details", () => {
  const prepared = preparePackageDraft(basic);
  assert.doesNotThrow(() => cleanDraft("packages", prepared, "island", true));
  assert.equal(prepared.badge, "Beach");
  assert.match(prepared.context, /travel dates/);
});

test("saving preserves staff-written extras and removes empty inclusion lines", () => {
  const prepared = preparePackageDraft({ ...basic, badge: "Summer special", context: "Offer available for July departures.", inclusions: [" Hotel ", "", "Transfers", "  "] });
  assert.equal(prepared.badge, "Summer special");
  assert.equal(prepared.context, "Offer available for July departures.");
  assert.deepEqual(prepared.inclusions, ["Hotel", "Transfers"]);
});
