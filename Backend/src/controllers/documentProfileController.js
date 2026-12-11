import {
  getDocumentProfile,
  saveDocumentProfile,
} from "../modules/documentProfileModule.js";
import {
  removeDocumentLogo,
  removeTemporaryMarketingUpload,
  verifyMarketingImage,
} from "../middleware/marketingUpload.js";
import { isValidGstin, normalizeGstin } from "../modules/gstinValidation.js";

const profileFields = new Set([
  "businessName",
  "logoUrl",
  "address",
  "gstNo",
  "tinNo",
  "cstNo",
  "website",
  "email",
  "phonePrimary",
  "phoneSecondary",
  "bankAccountNo",
  "bankBranch",
  "bankIfsc",
  "bankName",
  "validityDays",
  "cgstRate",
  "sgstRate",
  "termsAndConditions",
]);
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isOwnedLogo(value, userId) {
  const prefix = `/uploads/business-logos/${userId}-`;
  if (typeof value !== "string" || !value.startsWith(prefix)) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|png|webp)$/.test(
    value.slice(prefix.length),
  );
}

function validateProfile(body, userId) {
  if (!isObject(body) || Object.keys(body).some((field) => !profileFields.has(field))) {
    return { error: "Business profile fields are invalid." };
  }

  const stringLimits = {
    businessName: 150,
    logoUrl: 500,
    address: 1000,
    gstNo: 15,
    tinNo: 40,
    cstNo: 40,
    website: 255,
    email: 254,
    phonePrimary: 32,
    phoneSecondary: 32,
    bankAccountNo: 64,
    bankBranch: 150,
    bankIfsc: 20,
    bankName: 150,
    termsAndConditions: 5000,
  };
  const profile = {};

  for (const [field, maxLength] of Object.entries(stringLimits)) {
    const value = body[field] === undefined ? "" : body[field];
    if (typeof value !== "string" || value.trim().length > maxLength) {
      return { error: `${field} must be a string of at most ${maxLength} characters.` };
    }
    profile[field] = value.trim();
  }

  if (!profile.businessName) {
    return { error: "Business name is required." };
  }
  if (profile.logoUrl && !isOwnedLogo(profile.logoUrl, userId)) {
    return { error: "Business logo must be uploaded through this profile." };
  }
  if (profile.email && !emailPattern.test(profile.email)) {
    return { error: "Business email address is invalid." };
  }
  profile.gstNo = normalizeGstin(profile.gstNo);
  if (profile.gstNo && !isValidGstin(profile.gstNo)) {
    return { error: "GST number must be a valid 15-character GSTIN." };
  }

  const validityDays = body.validityDays === undefined ? 15 : body.validityDays;
  if (!Number.isInteger(validityDays) || validityDays < 1 || validityDays > 365) {
    return { error: "Quotation validity must be between 1 and 365 days." };
  }
  profile.validityDays = validityDays;

  for (const field of ["cgstRate", "sgstRate"]) {
    const value = body[field] === undefined ? 9 : body[field];
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 100) {
      return { error: `${field} must be a number between 0 and 100.` };
    }
    profile[field] = Math.round(value * 100) / 100;
  }

  return { profile };
}

export async function getDocumentProfileHandler(request, response) {
  const profile = await getDocumentProfile(request.auth.userId);
  return response.json({ profile });
}

export async function saveDocumentProfileHandler(request, response) {
  const validation = validateProfile(request.body, request.auth.userId);
  if (validation.error) return response.status(400).json({ message: validation.error });
  const profile = await saveDocumentProfile(request.auth.userId, validation.profile);
  return response.json({ profile });
}

export async function uploadDocumentLogoHandler(request, response) {
  if (!request.file) {
    return response.status(400).json({ message: "A business logo image is required." });
  }

  try {
    await verifyMarketingImage(request.file);
  } catch (error) {
    await removeTemporaryMarketingUpload(request.file);
    return response.status(400).json({ message: error.message });
  }

  const userId = request.auth.userId;
  const logoUrl = `/uploads/business-logos/${request.file.filename}`;
  let saved = false;
  try {
    const currentProfile = await getDocumentProfile(userId);
    const profile = await saveDocumentProfile(userId, {
      ...currentProfile,
      logoUrl,
    });
    saved = true;

    if (currentProfile.logoUrl && currentProfile.logoUrl !== logoUrl) {
      try {
        await removeDocumentLogo(currentProfile.logoUrl, userId);
      } catch (error) {
        console.error("Failed to remove a replaced business logo.", error);
      }
    }

    return response.status(201).json({ url: logoUrl, profile });
  } finally {
    if (!saved) await removeTemporaryMarketingUpload(request.file);
  }
}
