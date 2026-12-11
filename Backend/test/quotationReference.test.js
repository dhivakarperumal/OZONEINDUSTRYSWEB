import assert from "node:assert/strict";
import test from "node:test";
import { formatQuotationReference } from "../src/modules/quotationReference.js";

test("quotation references increment independently from the fiscal-year label", () => {
  assert.equal(formatQuotationReference(1001, "2026-06-15"), "OE-1001-2026-2027");
  assert.equal(formatQuotationReference(1002, "2026-06-16"), "OE-1002-2026-2027");
  assert.equal(formatQuotationReference(1003, "2026-06-17"), "OE-1003-2026-2027");
  assert.equal(formatQuotationReference(1004, "2027-04-01"), "OE-1004-2027-2028");
});

test("quotation references use the fiscal year containing the issue date", () => {
  assert.equal(formatQuotationReference(1001, "2027-03-31"), "OE-1001-2026-2027");
  assert.throws(() => formatQuotationReference(1000, "2026-06-15"));
  assert.throws(() => formatQuotationReference(1001, "2026-13-15"));
});
