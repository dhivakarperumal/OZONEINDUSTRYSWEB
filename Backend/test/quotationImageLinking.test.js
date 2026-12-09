import assert from "node:assert/strict";
import test from "node:test";
import { attachLatestSavedQuotationImages } from "../src/modules/quotationImageLinking.js";

const imageUrls = [
  "/uploads/quotation-images/11111111-1111-4111-8111-111111111111.jpg",
  "/uploads/quotation-images/22222222-2222-4222-8222-222222222222.jpg",
];

test("legacy quotations use images from the newest saved quotation with a matching mobile", () => {
  const quotations = [
    { customerMobile: "98765 43210", quotationImageUrls: [] },
    { customerMobile: "1111111111", quotationImageUrls: [] },
  ];
  const savedQuotations = [
    {
      customerMobile: "9876543210",
      quotationImageUrl: imageUrls[0],
      quotationImageUrls: [imageUrls[0], imageUrls[1]],
    },
    {
      customerMobile: "9876543210",
      quotationImageUrl: "/uploads/quotation-images/33333333-3333-4333-8333-333333333333.jpg",
      quotationImageUrls: [
        "/uploads/quotation-images/33333333-3333-4333-8333-333333333333.jpg",
      ],
    },
  ];

  const [matched, unmatched] = attachLatestSavedQuotationImages(
    quotations,
    savedQuotations,
  );

  assert.deepEqual(matched.quotationImageUrls, [imageUrls[0], imageUrls[1]]);
  assert.equal(matched.quotationImageUrl, imageUrls[0]);
  assert.deepEqual(unmatched.quotationImageUrls, []);
});

test("legacy quotation images take precedence over saved quotation images", () => {
  const original = {
    customerMobile: "9876543210",
    quotationImageUrl: imageUrls[0],
    quotationImageUrls: [imageUrls[0]],
  };
  const [result] = attachLatestSavedQuotationImages([original], [
    {
      customerMobile: "9876543210",
      quotationImageUrl: imageUrls[1],
      quotationImageUrls: [imageUrls[1]],
    },
  ]);

  assert.equal(result, original);
});

test("saved images are not attached when the legacy quotation has no matching mobile", () => {
  const original = {
    customerName: "No Match",
    customerMobile: "",
    quotationImageUrls: [],
  };
  const [result] = attachLatestSavedQuotationImages([original], [
    {
      customerName: "Another Customer",
      customerMobile: "9876543210",
      quotationImageUrl: imageUrls[0],
      quotationImageUrls: [imageUrls[0]],
    },
  ]);

  assert.equal(result, original);
});

test("legacy quotations without mobile use a unique exact customer-name match", () => {
  const legacyQuotation = {
    customerName: "  Dhivakar   P ",
    customerMobile: "",
    quotationImageUrls: [],
  };
  const [result] = attachLatestSavedQuotationImages([legacyQuotation], [
    {
      customerName: "DHIVAKAR P",
      customerMobile: "9876543210",
      quotationImageUrl: imageUrls[0],
      quotationImageUrls: imageUrls,
    },
  ]);

  assert.deepEqual(result.quotationImageUrls, imageUrls);
  assert.equal(result.quotationImageUrl, imageUrls[0]);
});

test("legacy quotations without mobile do not use ambiguous customer-name matches", () => {
  const legacyQuotation = {
    customerName: "Dhivakar P",
    customerMobile: "",
    quotationImageUrls: [],
  };
  const [result] = attachLatestSavedQuotationImages([legacyQuotation], [
    {
      customerName: "Dhivakar P",
      customerMobile: "9876543210",
      quotationImageUrl: imageUrls[0],
      quotationImageUrls: [imageUrls[0]],
    },
    {
      customerName: "DHIVAKAR P",
      customerMobile: "9876543211",
      quotationImageUrl: imageUrls[1],
      quotationImageUrls: [imageUrls[1]],
    },
  ]);

  assert.equal(result, legacyQuotation);
});
