const gstinPattern =
  /^(?:0[1-9]|[12][0-9]|3[0-8]|97)[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

export function normalizeGstin(value) {
  return typeof value === "string" ? value.trim().toUpperCase() : "";
}

export function isValidGstin(value) {
  return gstinPattern.test(normalizeGstin(value));
}
