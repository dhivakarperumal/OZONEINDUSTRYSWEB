import { validateQuotationImageFields } from "./quotationImageValidation.js";

export function normalizeQuotationMobile(value) {
  return typeof value === "string" ? value.replace(/\D/g, "") : "";
}

function normalizeQuotationName(value) {
  return typeof value === "string"
    ? value.trim().replace(/\s+/g, " ").toLowerCase()
    : "";
}

export function attachLatestSavedQuotationImages(quotations, savedQuotations) {
  const imageUrlsByMobile = new Map();
  const targetNameCounts = new Map();
  const savedQuotationCountsByName = new Map();
  const savedQuotationsByName = new Map();
  const targetMobiles = new Set(
    quotations
      .filter((quotation) => quotation.quotationImageUrls.length === 0)
      .map((quotation) => normalizeQuotationMobile(quotation.customerMobile))
      .filter(Boolean),
  );
  const targetNames = new Set(
    quotations
      .filter(
        (quotation) =>
          quotation.quotationImageUrls.length === 0 &&
          !normalizeQuotationMobile(quotation.customerMobile),
      )
      .map((quotation) => normalizeQuotationName(quotation.customerName))
      .filter(Boolean),
  );
  for (const quotation of quotations) {
    if (
      quotation.quotationImageUrls.length > 0 ||
      normalizeQuotationMobile(quotation.customerMobile)
    ) {
      continue;
    }
    const name = normalizeQuotationName(quotation.customerName);
    if (name) targetNameCounts.set(name, (targetNameCounts.get(name) || 0) + 1);
  }
  if (targetMobiles.size === 0 && targetNames.size === 0) return quotations;

  for (const savedQuotation of savedQuotations) {
    const name = normalizeQuotationName(savedQuotation.customerName);
    if (targetNames.has(name)) {
      savedQuotationCountsByName.set(
        name,
        (savedQuotationCountsByName.get(name) || 0) + 1,
      );
      if (!savedQuotationsByName.has(name)) {
        savedQuotationsByName.set(name, savedQuotation);
      }
    }

    const mobile = normalizeQuotationMobile(savedQuotation.customerMobile);
    if (!targetMobiles.has(mobile) || imageUrlsByMobile.has(mobile)) continue;

    const validation = validateQuotationImageFields(
      savedQuotation.quotationImageUrl || "",
      savedQuotation.quotationImageUrls,
    );
    if (validation.error) throw new Error(validation.error);
    if (validation.quotationImageUrls.length > 0) {
      imageUrlsByMobile.set(mobile, validation.quotationImageUrls);
    }
  }

  const imageUrlsByName = new Map();
  for (const [name, savedQuotation] of savedQuotationsByName) {
    if (
      savedQuotationCountsByName.get(name) !== 1 ||
      targetNameCounts.get(name) !== 1
    ) {
      continue;
    }

    const validation = validateQuotationImageFields(
      savedQuotation.quotationImageUrl || "",
      savedQuotation.quotationImageUrls,
    );
    if (validation.error) throw new Error(validation.error);
    if (validation.quotationImageUrls.length > 0) {
      imageUrlsByName.set(name, validation.quotationImageUrls);
    }
  }

  return quotations.map((quotation) => {
    if (quotation.quotationImageUrls.length > 0) return quotation;
    const mobile = normalizeQuotationMobile(quotation.customerMobile);
    const imageUrls = mobile
      ? imageUrlsByMobile.get(mobile)
      : imageUrlsByName.get(normalizeQuotationName(quotation.customerName));
    return imageUrls
      ? {
          ...quotation,
          quotationImageUrl: imageUrls[0],
          quotationImageUrls: imageUrls,
        }
      : quotation;
  });
}
