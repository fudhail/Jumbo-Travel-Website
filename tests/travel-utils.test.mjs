import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { seedPackages } from "../src/data/packages.ts";
import { createEmail, createWhatsApp } from "../src/utils/enquiryEmail.ts";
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
    assert.equal(parsed.pathname, "fudhailmrahman@gmail.com");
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



describe("createWhatsApp", () => {
  it("keeps the configured test recipient and encodes the complete enquiry as one text parameter", () => {
    const item = { ...seedPackages[0], title: "Family & Islands\r\nCruise" };
    const values = { name: "  Sam  ", email: "sam@example.com", phone: "", departure: "2027-02-10", adults: "2", children: "1", message: "Budget 100% flexible &phone=other" };
    const url = new URL(createWhatsApp(item, values));
    assert.equal(url.origin, "https://api.whatsapp.com");
    assert.equal(url.pathname, "/send");
    assert.equal(url.searchParams.get("phone"), "919539170177");
    assert.deepEqual([...url.searchParams.keys()], ["phone", "text"]);
    assert.equal(url.searchParams.get("text"), createEmail(item, values).body);
    assert.ok(url.searchParams.get("text").includes("Package: Family & Islands Cruise"));
    assert.ok(url.searchParams.get("text").includes("Preferred departure: 2027-02-10"));
    assert.ok(url.searchParams.get("text").includes("Children: 1"));
  });
});
