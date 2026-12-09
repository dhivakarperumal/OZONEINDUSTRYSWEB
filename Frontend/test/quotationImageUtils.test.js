import assert from "node:assert/strict";
import test from "node:test";
import {
  findLatestQuotationImages,
  getQuotationImageLibrary,
  getUnambiguousQuotationImageFallback,
} from "../src/Admin/Quotation/quotationImageUtils.js";

test("finds quotation images by normalized mobile and keeps the legacy single image", () => {
  const result = findLatestQuotationImages(
    [
      {
        id: 2,
        customerMobile: "98765-43210",
        quotationImageUrl: "/uploads/quotation-images/12345678-1234-1234-1234-123456789abc.jpg",
        quotationImageUrls: [],
      },
    ],
    "9876543210",
    "",
    "",
  );

  assert.deepEqual(result, {
    imageUrls: [
      "/uploads/quotation-images/12345678-1234-1234-1234-123456789abc.jpg",
    ],
    customerName: "",
    matchType: "mobile",
  });
});

test("does not match an ambiguous customer name", () => {
  const result = findLatestQuotationImages(
    [
      {
        id: 2,
        customerName: "Alex Smith",
        quotationImageUrls: [
          "/uploads/quotation-images/12345678-1234-1234-1234-123456789abc.jpg",
        ],
      },
      {
        id: 1,
        customerName: "Alex Smith",
        quotationImageUrls: [
          "/uploads/quotation-images/abcdefab-1234-1234-1234-123456789abc.jpg",
        ],
      },
    ],
    "",
    "Alex Smith",
    "",
  );

  assert.equal(result, null);
});

test("builds a unique image library from valid quotation image URLs", () => {
  const library = getQuotationImageLibrary([
    {
      customerName: "Alex Smith",
      quotationImageUrls: [
        "/uploads/quotation-images/12345678-1234-1234-1234-123456789abc.jpg",
        "/uploads/quotation-images/invalid.jpg",
      ],
    },
    {
      customerName: "Alex Smith",
      quotationImageUrl:
        "/uploads/quotation-images/12345678-1234-1234-1234-123456789abc.jpg",
    },
  ]);

  assert.equal(library.length, 1);
  assert.equal(
    library[0].imageUrl,
    "/uploads/quotation-images/12345678-1234-1234-1234-123456789abc.jpg",
  );
});

test("uses a single image-bearing quotation as an unambiguous fallback", () => {
  const result = getUnambiguousQuotationImageFallback([
    {
      id: 1,
      customerName: "Stored customer",
      quotationImageUrls: [
        "/uploads/quotation-images/12345678-1234-1234-1234-123456789abc.jpg",
        "/uploads/quotation-images/abcdefab-1234-1234-1234-123456789abc.webp",
      ],
    },
    { id: 2, customerName: "No image", quotationImageUrls: [] },
  ]);

  assert.equal(result.matchType, "only-image-bearing-quotation");
  assert.equal(result.imageUrls.length, 2);
  assert.equal(result.customerName, "Stored customer");
});

test("does not use a global fallback when multiple quotation records have images", () => {
  const result = getUnambiguousQuotationImageFallback([
    {
      id: 1,
      quotationImageUrls: [
        "/uploads/quotation-images/12345678-1234-1234-1234-123456789abc.jpg",
      ],
    },
    {
      id: 2,
      quotationImageUrls: [
        "/uploads/quotation-images/abcdefab-1234-1234-1234-123456789abc.webp",
      ],
    },
  ]);

  assert.equal(result, null);
});
