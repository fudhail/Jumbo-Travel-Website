import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { seedPackages } from "../src/data/packages.ts";
import { createEmail } from "../src/utils/enquiryEmail.ts";
import { getInstagramEmbed } from "../src/utils/instagram.ts";

describe("createEmail", () => {
  it("encodes a single subject and preserves enquiry text and Unicode", () => {
    const item = { ...seedPackages[0], title: "Türkiye & Greece\r\nCruise" };
    const email = createEmail(item, {
      name: "  Léa & Omar  ",
      email: "lea+travel@example.com",
      phone: "",
      departure: "",
      adults: "2",
      children: "0",
      message: "Can we travel in June?\nBudget: 100% flexible & open.",
    });
    const parsed = new URL(email.url);
    assert.equal(parsed.protocol, "mailto:");
    assert.equal(parsed.pathname, "hello@jumbotravels.com");
    assert.deepEqual([...parsed.searchParams.keys()], ["subject", "body"]);
    assert.equal(parsed.searchParams.get("subject"), "Package enquiry: Türkiye & Greece Cruise");
    assert.equal(parsed.searchParams.get("body"), email.body);
    assert.ok(email.body.includes("Name: Léa & Omar\nEmail: lea+travel@example.com"));
    assert.ok(email.body.includes("Preferred departure: Flexible / to discuss"));
    assert.ok(email.body.includes("Budget: 100% flexible & open."));
  });
});

describe("getInstagramEmbed", () => {
  for (const [input, path] of [
    ["https://www.instagram.com/reel/Ab_-4/?igsh=test", "/reel/Ab_-4/embed/"],
    ["https://instagram.com/p/abc", "/p/abc/embed/"],
  ]) {
    it(`normalizes ${input}`, () => {
      assert.equal(getInstagramEmbed(input), "https://www.instagram.com" + path);
    });
  }

  for (const input of [
    undefined, "", "not a URL", "http://www.instagram.com/reel/abc/",
    "https://instagram.com.example.com/reel/abc/",
    "https://instagram.com@example.com/reel/abc/",
    "https://user@instagram.com/reel/abc/",
    "https://instagram.com:1234/p/abc/",
    "https://instagram.com/jumbotravels/", "https://instagram.com/p/abc/embed/",
    "https://instagram.com/reel/abc%2Fdef/",
  ]) {
    it(`rejects ${input}`, () => {
      assert.equal(getInstagramEmbed(input), null);
    });
  }
});


