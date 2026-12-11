import assert from "node:assert/strict";
import test from "node:test";
import {
  isValidGstin,
  normalizeGstin,
} from "../src/modules/gstinValidation.js";

test("GSTIN validation accepts valid-format values and normalizes case", () => {
  assert.equal(isValidGstin("22AAAAA0000A1Z5"), true);
  assert.equal(isValidGstin(" 22aaaaa0000a1z5 "), true);
  assert.equal(normalizeGstin(" 22aaaaa0000a1z5 "), "22AAAAA0000A1Z5");
});

test("GSTIN validation rejects malformed values", () => {
  for (const value of [
    "",
    "78686585868568568",
    "00AAAAA0000A1Z5",
    "22AAAAA0000A1Z",
  ]) {
    assert.equal(isValidGstin(value), false);
  }
});
