import assert from "node:assert/strict";
import test from "node:test";
import { validateQuotationImageFields } from "../src/modules/quotationImageValidation.js";

const quotationImages = Array.from(
  { length: 5 },
  (_, index) =>
    `/uploads/quotation-images/11111111-1111-4111-8111-11111111111${index}.jpg`,
);

test("quotation image validation preserves legacy single images", () => {
  assert.deepEqual(
    validateQuotationImageFields(quotationImages[0]),
    {
      quotationImageUrl: quotationImages[0],
      quotationImageUrls: [quotationImages[0]],
    },
  );
});

test("quotation image validation accepts up to five images", () => {
  assert.deepEqual(
    validateQuotationImageFields("", quotationImages),
    {
      quotationImageUrl: quotationImages[0],
      quotationImageUrls: quotationImages,
    },
  );
});

test("quotation image validation rejects too many or invalid image URLs", () => {
  assert.equal(
    validateQuotationImageFields("", [...quotationImages, quotationImages[0]]).error,
    "Quotation images are invalid.",
  );
  assert.equal(
    validateQuotationImageFields("", ["/uploads/other/image.jpg"]).error,
    "Quotation images are invalid.",
  );
});
