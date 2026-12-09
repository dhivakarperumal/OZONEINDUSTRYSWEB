export const CODE_TYPE_KEYS = [
  "product",
  "quotation",
  "customer",
  "category",
  "service",
  "gallery",
  "marketing",
];

export const DEFAULT_CODE_SETTINGS = {
  shopPrefix: "OZ",
  separator: "-",
  codes: Object.fromEntries(
    [
      ["product", "PR"],
      ["quotation", "QT"],
      ["customer", "CU"],
      ["category", "CA"],
      ["service", "SV"],
      ["gallery", "GA"],
      ["marketing", "MK"],
    ].map(([key, prefix]) => [key, { prefix, digits: 3 }]),
  ),
};

const allowedSettingsFields = new Set(["shopPrefix", "separator", "codes"]);
const allowedSeparators = new Set(["-", "_", "/"]);
const shopPrefixPattern = /^[A-Z0-9]+$/;
const codePrefixPattern = /^[A-Z0-9]+(?:[-_/][A-Z0-9]+)*$/;

export function validateCodeSettings(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Code settings are required." };
  }
  if (Object.keys(body).some((field) => !allowedSettingsFields.has(field))) {
    return { error: "The request contains unsupported code settings fields." };
  }

  const shopPrefix =
    typeof body.shopPrefix === "string" ? body.shopPrefix.trim().toUpperCase() : "";
  if (!shopPrefixPattern.test(shopPrefix) || shopPrefix.length > 10) {
    return { error: "Shop prefix must contain 1 to 10 letters or numbers." };
  }
  if (typeof body.separator !== "string" || !allowedSeparators.has(body.separator)) {
    return { error: "Separator must be a hyphen, underscore, or slash." };
  }
  if (
    !body.codes ||
    typeof body.codes !== "object" ||
    Array.isArray(body.codes) ||
    Object.keys(body.codes).length !== CODE_TYPE_KEYS.length ||
    CODE_TYPE_KEYS.some((key) => !Object.hasOwn(body.codes, key)) ||
    Object.keys(body.codes).some((key) => !CODE_TYPE_KEYS.includes(key))
  ) {
    return { error: "Code type settings are incomplete or invalid." };
  }

  const codes = {};
  for (const key of CODE_TYPE_KEYS) {
    const config = body.codes[key];
    if (
      !config ||
      typeof config !== "object" ||
      Array.isArray(config) ||
      Object.keys(config).some((field) => !["prefix", "digits"].includes(field))
    ) {
      return { error: `${key} code settings are invalid.` };
    }

    const prefix =
      typeof config.prefix === "string" ? config.prefix.trim().toUpperCase() : "";
    if (!codePrefixPattern.test(prefix) || prefix.length > 12) {
      return {
        error: `${key} prefix must contain 1 to 12 letters or numbers, with optional internal separators.`,
      };
    }
    if (!Number.isInteger(config.digits) || config.digits < 1 || config.digits > 8) {
      return { error: `${key} number length must be between 1 and 8.` };
    }
    codes[key] = { prefix, digits: config.digits };
  }

  return {
    settings: {
      shopPrefix,
      separator: body.separator,
      codes,
    },
  };
}
