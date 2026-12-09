const quotationImagePattern =
  /^\/uploads\/quotation-images\/[0-9a-f-]{36}\.(jpg|png|webp)$/i;

export function validateQuotationImageFields(imageUrl, imageUrls) {
  const legacyImageUrl = imageUrl === undefined ? "" : imageUrl;
  if (
    typeof legacyImageUrl !== "string" ||
    legacyImageUrl.length > 500 ||
    (legacyImageUrl && !quotationImagePattern.test(legacyImageUrl))
  ) {
    return { error: "Quotation image is invalid." };
  }

  const urls = imageUrls === undefined
    ? legacyImageUrl
      ? [legacyImageUrl]
      : []
    : imageUrls;
  if (
    !Array.isArray(urls) ||
    urls.length > 5 ||
    urls.some(
      (url) =>
        typeof url !== "string" ||
        !quotationImagePattern.test(url),
    )
  ) {
    return { error: "Quotation images are invalid." };
  }

  return {
    quotationImageUrl: urls[0] || "",
    quotationImageUrls: urls,
  };
}
