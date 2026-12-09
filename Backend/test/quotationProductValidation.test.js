import assert from "node:assert/strict";
import test from "node:test";
import { validateQuotationProductFields } from "../src/modules/quotationProductValidation.js";

test("quotation product validation trims names and accepts zero price", () => {
  assert.deepEqual(
    validateQuotationProductFields({
      productName: "  Sliding Screen  ",
      squareFitPrice: "0",
    }),
    { fields: { productName: "Sliding Screen", squareFitPrice: 0 } },
  );
});

test("quotation product validation rejects missing names and invalid prices", () => {
  for (const fields of [
    { productName: " ", squareFitPrice: "12" },
    { productName: "Screen", squareFitPrice: "-1" },
    { productName: "Screen", squareFitPrice: "1.234" },
    { productName: "Screen", squareFitPrice: "100000000" },
    { productName: "Screen", squareFitPrice: "12", productId: "PR001" },
  ]) {
    assert.ok(validateQuotationProductFields(fields).error);
  }
});
