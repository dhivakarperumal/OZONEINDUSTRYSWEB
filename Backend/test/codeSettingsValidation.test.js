import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_CODE_SETTINGS,
  validateCodeSettings,
} from "../src/modules/codeSettingsValidation.js";

test("code settings validation accepts marketing and normalizes prefixes", () => {
  const input = structuredClone(DEFAULT_CODE_SETTINGS);
  input.shopPrefix = "oz";
  input.codes.marketing.prefix = "mk";
  input.codes.quotation.prefix = "qt-2026-2027";

  assert.deepEqual(validateCodeSettings(input), {
    settings: {
      ...DEFAULT_CODE_SETTINGS,
      shopPrefix: "OZ",
      codes: {
        ...DEFAULT_CODE_SETTINGS.codes,
        marketing: { prefix: "MK", digits: 3 },
        quotation: { prefix: "QT-2026-2027", digits: 3 },
      },
    },
  });
});

test("code settings validation rejects missing types and invalid digit lengths", () => {
  const missingMarketing = structuredClone(DEFAULT_CODE_SETTINGS);
  delete missingMarketing.codes.marketing;
  assert.ok(validateCodeSettings(missingMarketing).error);

  const invalidDigits = structuredClone(DEFAULT_CODE_SETTINGS);
  invalidDigits.codes.marketing.digits = 9;
  assert.ok(validateCodeSettings(invalidDigits).error);

  const invalidPrefix = structuredClone(DEFAULT_CODE_SETTINGS);
  invalidPrefix.codes.quotation.prefix = "QT--2026";
  assert.ok(validateCodeSettings(invalidPrefix).error);
});
