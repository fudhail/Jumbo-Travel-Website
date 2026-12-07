import assert from "node:assert/strict";
import test from "node:test";
import { combineDialCode } from "../src/utils/phone.ts";

test("phone country code combines local numbers without doubling pasted international prefixes", () => {
  assert.equal(combineDialCode("+965", " 5555 1234 "), "+965 5555 1234");
  assert.equal(combineDialCode("+91", "9539170177"), "+91 9539170177");
  assert.equal(combineDialCode("+965", "+919539170177"), "+919539170177");
  assert.equal(combineDialCode("+81", ""), "");
});
