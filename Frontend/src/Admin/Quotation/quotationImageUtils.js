export function normalizeQuotationMobile(value) {
  return typeof value === "string" ? value.replace(/\D/g, "") : "";
}

export function normalizeCustomerName(value) {
  return typeof value === "string"
    ? value.trim().replace(/\s+/g, " ").toLowerCase()
    : "";
}

export function normalizeCustomerEmail(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

export function getQuotationImageUrls(quotation) {
  const imageUrls =
    Array.isArray(quotation.quotationImageUrls) &&
    quotation.quotationImageUrls.length > 0
      ? quotation.quotationImageUrls
      : quotation.quotationImageUrl
        ? [quotation.quotationImageUrl]
        : [];
  return imageUrls.filter(
    (url) =>
      typeof url === "string" &&
      /^\/uploads\/quotation-images\/[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(
        url,
      ),
  );
}

export function getQuotationImageLibrary(quotations) {
  const imageRecords = new Map();
  for (const quotation of quotations) {
    for (const imageUrl of getQuotationImageUrls(quotation)) {
      if (!imageRecords.has(imageUrl)) {
        imageRecords.set(imageUrl, {
          imageUrl,
          customerName: quotation.customerName || "",
          customerMobile: quotation.customerMobile || "",
          customerEmail: quotation.customerEmail || "",
          customerAddress: quotation.customerAddress || "",
          customerGstNo: quotation.customerGstNo || "",
          quoteNumber: quotation.quoteNumber || "",
        });
      }
    }
  }
  return Array.from(imageRecords.values());
}

export function findLatestQuotationImages(
  quotations,
  mobile,
  customerName,
  customerEmail,
) {
  const mobileQuotation = mobile
    ? quotations
        .filter(
          (quotation) =>
            normalizeQuotationMobile(quotation.customerMobile) === mobile,
        )
        .sort((left, right) => Number(right.id) - Number(left.id))
        .find((quotation) => getQuotationImageUrls(quotation).length > 0)
    : null;
  if (mobileQuotation) {
    return {
      imageUrls: getQuotationImageUrls(mobileQuotation),
      customerName: mobileQuotation.customerName || "",
      matchType: "mobile",
    };
  }

  const normalizedName = normalizeCustomerName(customerName);
  const normalizedEmail = normalizeCustomerEmail(customerEmail);
  if (normalizedName && normalizedEmail) {
    const emailQuotation = quotations
      .filter(
        (quotation) =>
          normalizeCustomerName(quotation.customerName) === normalizedName &&
          normalizeCustomerEmail(quotation.customerEmail) === normalizedEmail,
      )
      .sort((left, right) => Number(right.id) - Number(left.id))
      .find((quotation) => getQuotationImageUrls(quotation).length > 0);
    if (emailQuotation) {
      return {
        imageUrls: getQuotationImageUrls(emailQuotation),
        customerName: emailQuotation.customerName || "",
        matchType: "email",
      };
    }
  }

  if (!normalizedName) return null;
  const nameMatches = quotations.filter(
    (quotation) =>
      normalizeCustomerName(quotation.customerName) === normalizedName,
  );
  if (nameMatches.length !== 1) return null;
  const quotation = nameMatches[0];
  const imageUrls = getQuotationImageUrls(quotation);
  return imageUrls.length > 0
    ? {
        imageUrls,
        customerName: quotation.customerName || "",
        matchType: "name",
      }
    : null;
}

export function getUnambiguousQuotationImageFallback(quotations) {
  const imageBearingQuotations = quotations.filter(
    (quotation) => getQuotationImageUrls(quotation).length > 0,
  );
  if (imageBearingQuotations.length !== 1) return null;

  return {
    imageUrls: getQuotationImageUrls(imageBearingQuotations[0]),
    customerName: imageBearingQuotations[0].customerName || "",
    matchType: "only-image-bearing-quotation",
  };
}
