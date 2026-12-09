const allowedFields = new Set(["productName", "squareFitPrice"]);
const pricePattern = /^\d+(?:\.\d{1,2})?$/;
const maximumPrice = 99999999.99;

export function validateQuotationProductFields(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Product details are required." };
  }
  if (Object.keys(body).some((field) => !allowedFields.has(field))) {
    return { error: "The request contains unsupported product fields." };
  }

  const productName =
    typeof body.productName === "string" ? body.productName.trim() : "";
  if (!productName || productName.length > 150) {
    return {
      error: "Product name is required and must be at most 150 characters.",
    };
  }

  const rawPrice = body.squareFitPrice;
  if (
    (typeof rawPrice !== "string" && typeof rawPrice !== "number") ||
    !pricePattern.test(String(rawPrice))
  ) {
    return { error: "Square feet price must be a valid non-negative amount." };
  }
  const squareFitPrice = Number(rawPrice);
  if (!Number.isFinite(squareFitPrice) || squareFitPrice > maximumPrice) {
    return {
      error: "Square feet price must be between 0 and 99,999,999.99.",
    };
  }

  return { fields: { productName, squareFitPrice } };
}
