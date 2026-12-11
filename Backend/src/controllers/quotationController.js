import { getDocumentProfile } from "../modules/documentProfileModule.js";
import {
  calculateQuotation,
} from "../modules/businessDocumentUtils.js";
import {
  createQuotation as insertQuotation,
  deleteQuotation as removeQuotation,
  getQuotation as findQuotation,
  getQuotationsByIds as findQuotationsByIds,
  listQuotations as findQuotations,
  updateQuotation as replaceQuotation,
} from "../modules/quotationModule.js";
import {
  copyLegacyQuotations as copyIntoSavedQuotations,
  createSavedQuotation as insertSavedQuotation,
  deleteSavedQuotation as removeSavedQuotation,
  getSavedQuotation as findSavedQuotation,
  listSavedQuotations as findSavedQuotations,
  updateSavedQuotationStatus as changeSavedQuotationStatus,
  updateSavedQuotation as replaceSavedQuotation,
} from "../modules/savedQuotationModule.js";
import { validateQuotationImageFields } from "../modules/quotationImageValidation.js";
import { isValidGstin, normalizeGstin } from "../modules/gstinValidation.js";
import {
  removeTemporaryMarketingUpload,
  verifyMarketingImage,
} from "../middleware/marketingUpload.js";
import { parseDateRangeQuery } from "../modules/dateRange.js";

const quotationFields = new Set([
  "issueDate",
  "validDays",
  "customerName",
  "customerAddress",
  "customerMobile",
  "customerEmail",
  "customerGstNo",
  "technicianCharges",
  "cgstRate",
  "sgstRate",
  "items",
  "quotationImageUrl",
  "quotationImageUrls",
]);
const itemFields = new Set([
  "systemType",
  "widthCm",
  "heightCm",
  "quantity",
  "rate",
  "remark",
]);
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const savedQuotationStatuses = new Set([
  "Pending",
  "Converted",
  "Completed",
  "Cancelled",
  "Follow-up",
]);

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validateText(value, field, maxLength, fallback = "") {
  const result = value === undefined ? fallback : value;
  if (typeof result !== "string" || result.trim().length > maxLength) {
    return { error: `${field} must be a string of at most ${maxLength} characters.` };
  }
  return { value: result.trim() };
}

function validateNumber(value, field, { min = 0, max = 1000000000 } = {}) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max) {
    return { error: `${field} must be a number between ${min} and ${max}.` };
  }
  return { value };
}

function isValidDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsedDate = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsedDate.getTime()) &&
    parsedDate.toISOString().slice(0, 10) === value;
}

function isValidFollowUp(value) {
  return isObject(value) &&
    Object.keys(value).every((field) => field === "date" || field === "note") &&
    isValidDate(value.date) &&
    typeof value.note === "string" &&
    value.note.length <= 1000;
}

function validateQuotation(body, profile) {
  if (!isObject(body) || Object.keys(body).some((field) => !quotationFields.has(field))) {
    return { error: "Quotation fields are invalid." };
  }

  const imageFields = validateQuotationImageFields(
    body.quotationImageUrl,
    body.quotationImageUrls,
  );
  if (imageFields.error) return { error: imageFields.error };

  const customerName = validateText(body.customerName, "Customer name", 150);
  const customerAddress = validateText(body.customerAddress, "Customer address", 1000);
  const customerMobile = validateText(body.customerMobile, "Customer mobile", 32);
  const customerEmail = validateText(body.customerEmail, "Customer email", 254);
  const customerGstNo = validateText(body.customerGstNo, "Customer GST number", 15);
  if (
    customerName.error ||
    customerAddress.error ||
    customerMobile.error ||
    customerEmail.error ||
    customerGstNo.error
  ) {
    return {
      error:
        customerName.error ||
        customerAddress.error ||
        customerMobile.error ||
        customerEmail.error ||
        customerGstNo.error,
    };
  }
  if (customerEmail.value && !emailPattern.test(customerEmail.value)) {
    return { error: "Customer email address is invalid." };
  }
  if (customerGstNo.value && !isValidGstin(customerGstNo.value)) {
    return { error: "Customer GST number must be a valid 15-character GSTIN." };
  }

  const issueDate = body.issueDate;
  if (!isValidDate(issueDate)) return { error: "Quotation date is invalid." };
  const validDays = body.validDays === undefined ? profile.validityDays : body.validDays;
  if (!Number.isInteger(validDays) || validDays < 1 || validDays > 365) {
    return { error: "Quotation validity must be between 1 and 365 days." };
  }
  const technicianChargesValidation = body.technicianCharges === undefined
    ? { value: 0 }
    : validateNumber(body.technicianCharges, "Technician charges", { max: 100000000 });
  if (technicianChargesValidation.error) {
    return { error: technicianChargesValidation.error };
  }
  const technicianCharges = Math.round(technicianChargesValidation.value * 100) / 100;

  const cgstRate = body.cgstRate === undefined ? profile.cgstRate : body.cgstRate;
  const sgstRate = body.sgstRate === undefined ? profile.sgstRate : body.sgstRate;
  if (
    typeof cgstRate !== "number" ||
    !Number.isFinite(cgstRate) ||
    cgstRate < 0 ||
    cgstRate > 100 ||
    typeof sgstRate !== "number" ||
    !Number.isFinite(sgstRate) ||
    sgstRate < 0 ||
    sgstRate > 100
  ) {
    return { error: "GST rates must be numbers between 0 and 100." };
  }
  if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 100) {
    return { error: "A quotation must contain between 1 and 100 items." };
  }

  const items = [];
  for (const [index, item] of body.items.entries()) {
    if (!isObject(item) || Object.keys(item).some((field) => !itemFields.has(field))) {
      return { error: `Quotation item ${index + 1} is invalid.` };
    }
    const systemType = validateText(item.systemType, "System type", 255);
    const remark = validateText(item.remark, "Remark", 500);
    if (systemType.error || remark.error) {
      return { error: systemType.error || remark.error };
    }
    if (!systemType.value) return { error: `System type is required for item ${index + 1}.` };

    const widthCm = validateNumber(item.widthCm, "Width (cm)", { min: 0.01, max: 100000 });
    const heightCm = validateNumber(item.heightCm, "Height (cm)", { min: 0.01, max: 100000 });
    const quantity = validateNumber(item.quantity, "Quantity", { min: 0.01, max: 100000 });
    const rate = validateNumber(item.rate, "Rate", { max: 100000000 });
    if (widthCm.error || heightCm.error || quantity.error || rate.error) {
      return { error: widthCm.error || heightCm.error || quantity.error || rate.error };
    }
    items.push({
      systemType: systemType.value,
      widthCm: Math.round(widthCm.value * 100) / 100,
      heightCm: Math.round(heightCm.value * 100) / 100,
      quantity: Math.round(quantity.value * 100) / 100,
      rate: Math.round(rate.value * 100) / 100,
      remark: remark.value,
    });
  }

  const fields = {
    issueDate,
    validDays,
    customerName: customerName.value,
    customerAddress: customerAddress.value,
    customerMobile: customerMobile.value,
    customerEmail: customerEmail.value,
    customerGstNo: normalizeGstin(customerGstNo.value),
    quotationImageUrl: imageFields.quotationImageUrl,
    quotationImageUrls: imageFields.quotationImageUrls,
  };
  const calculation = calculateQuotation(
    items,
    technicianCharges,
    Math.round(cgstRate * 100) / 100,
    Math.round(sgstRate * 100) / 100,
  );
  if (!Number.isFinite(calculation.totalAmount) || calculation.totalAmount > 999999999999.99) {
    return { error: "Quotation total exceeds the supported amount limit." };
  }
  return { fields, calculation };
}

function parseId(value) {
  if (!/^[1-9]\d*$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) ? id : null;
}

export async function listQuotationsHandler(request, response) {
  const quotations = await findQuotations(request.auth.userId);
  return response.json({ quotations });
}

export async function getQuotationHandler(request, response) {
  const id = parseId(request.params.id);
  if (!id) return response.status(400).json({ message: "Quotation ID is invalid." });
  const quotation = await findQuotation(request.auth.userId, id);
  if (!quotation) return response.status(404).json({ message: "Quotation not found." });
  return response.json({ quotation });
}

export async function createQuotationHandler(request, response) {
  const profile = await getDocumentProfile(request.auth.userId);
  const validation = validateQuotation(request.body, profile);
  if (validation.error) return response.status(400).json({ message: validation.error });

  const quotation = await insertQuotation(
    request.auth.userId,
    validation.fields,
    validation.calculation,
    profile,
  );
  return response.status(201).json({ quotation });
}

export async function updateQuotationHandler(request, response) {
  const id = parseId(request.params.id);
  if (!id) return response.status(400).json({ message: "Quotation ID is invalid." });

  const profile = await getDocumentProfile(request.auth.userId);
  const validation = validateQuotation(request.body, profile);
  if (validation.error) return response.status(400).json({ message: validation.error });

  const quotation = await replaceQuotation(
    request.auth.userId,
    id,
    validation.fields,
    validation.calculation,
    profile,
  );
  if (!quotation) return response.status(404).json({ message: "Quotation not found." });
  return response.json({ quotation });
}

export async function deleteQuotationHandler(request, response) {
  const id = parseId(request.params.id);
  if (!id) return response.status(400).json({ message: "Quotation ID is invalid." });
  const deleted = await removeQuotation(request.auth.userId, id);
  if (!deleted) return response.status(404).json({ message: "Quotation not found." });
  return response.json({ message: "Quotation deleted." });
}

export async function listSavedQuotationsHandler(request, response) {
  const { dateRange, error } = parseDateRangeQuery(request.query);
  if (error) return response.status(400).json({ message: error });
  const quotations = await findSavedQuotations(request.auth.userId, dateRange);
  return response.json({ quotations });
}

export async function updateSavedQuotationStatusHandler(request, response) {
  const id = parseId(request.params.id);
  if (!id) return response.status(400).json({ message: "Quotation ID is invalid." });
  const body = request.body;
  const allowedFields = new Set([
    "status",
    "cancellationReason",
    "followUps",
  ]);
  if (
    !isObject(body) ||
    Object.keys(body).some((field) => !allowedFields.has(field)) ||
    !savedQuotationStatuses.has(body.status) ||
    (body.cancellationReason !== undefined &&
      (typeof body.cancellationReason !== "string" ||
        body.cancellationReason.length > 1000)) ||
    (body.status === "Cancelled" &&
      !body.cancellationReason?.trim()) ||
    (body.status === "Follow-up" &&
      (!Array.isArray(body.followUps) ||
        body.followUps.length === 0 ||
        !body.followUps.every(isValidFollowUp))) ||
    (body.status !== "Follow-up" && body.followUps !== undefined)
  ) {
    return response.status(400).json({ message: "Quotation status is invalid." });
  }

  const quotation = await changeSavedQuotationStatus(
    request.auth.userId,
    id,
    body.status,
    body.cancellationReason?.trim() || "",
    (body.followUps || []).map((followUp) => ({
      date: followUp.date,
      note: followUp.note.trim(),
    })),
  );
  if (!quotation) return response.status(404).json({ message: "Quotation not found." });
  if (quotation.status === "Completed" && body.status !== "Completed") {
    return response.status(409).json({
      message: "Completed quotations cannot be changed.",
    });
  }
  return response.json({ quotation });
}

export async function getSavedQuotationHandler(request, response) {
  const id = parseId(request.params.id);
  if (!id) return response.status(400).json({ message: "Quotation ID is invalid." });
  const quotation = await findSavedQuotation(request.auth.userId, id);
  if (!quotation) return response.status(404).json({ message: "Quotation not found." });
  return response.json({ quotation });
}

export async function uploadQuotationImageHandler(request, response) {
  if (!request.file) {
    return response.status(400).json({ message: "Choose an image to upload." });
  }
  try {
    await verifyMarketingImage(request.file);
    return response.status(201).json({
      url: `/uploads/quotation-images/${request.file.filename}`,
    });
  } catch (error) {
    await removeTemporaryMarketingUpload(request.file);
    return response.status(400).json({
      message: error.message || "The uploaded quotation image is invalid.",
    });
  }
}

export async function uploadQuotationImagesHandler(request, response) {
  const files = Array.isArray(request.files) ? request.files : [];
  if (files.length === 0) {
    return response.status(400).json({ message: "Choose at least one image to upload." });
  }
  try {
    for (const file of files) {
      await verifyMarketingImage(file);
    }
    return response.status(201).json({
      urls: files.map((file) => `/uploads/quotation-images/${file.filename}`),
    });
  } catch (error) {
    await Promise.all(files.map(removeTemporaryMarketingUpload));
    return response.status(400).json({
      message: error.message || "One or more quotation images are invalid.",
    });
  }
}

export async function createSavedQuotationHandler(request, response) {
  const profile = await getDocumentProfile(request.auth.userId);
  const validation = validateQuotation(request.body, profile);
  if (validation.error) return response.status(400).json({ message: validation.error });

  const result = await insertSavedQuotation(
    request.auth.userId,
    validation.fields,
    validation.calculation,
    profile,
  );
  return response.status(201).json(result);
}

export async function updateSavedQuotationHandler(request, response) {
  const id = parseId(request.params.id);
  if (!id) return response.status(400).json({ message: "Quotation ID is invalid." });

  const existingQuotation = await findSavedQuotation(request.auth.userId, id);
  if (!existingQuotation) {
    return response.status(404).json({ message: "Quotation not found." });
  }
  if (existingQuotation.status === "Completed") {
    return response.status(409).json({
      message: "Completed quotations cannot be edited.",
    });
  }

  const profile = await getDocumentProfile(request.auth.userId);
  const validation = validateQuotation(request.body, profile);
  if (validation.error) return response.status(400).json({ message: validation.error });

  const quotation = await replaceSavedQuotation(
    request.auth.userId,
    id,
    validation.fields,
    validation.calculation,
    profile,
  );
  if (!quotation) return response.status(404).json({ message: "Quotation not found." });
  return response.json({ quotation });
}

export async function copyLegacyQuotationsHandler(request, response) {
  const body = request.body;
  if (
    !isObject(body) ||
    Object.keys(body).some((field) => field !== "ids") ||
    !Array.isArray(body.ids) ||
    body.ids.length < 1 ||
    body.ids.length > 500 ||
    body.ids.some((id) => !Number.isSafeInteger(id) || id < 1)
  ) {
    return response.status(400).json({
      message: "Select between 1 and 500 valid quotation records to copy.",
    });
  }

  const ids = [...new Set(body.ids)];
  const quotations = await findQuotationsByIds(request.auth.userId, ids);
  if (quotations.length !== ids.length) {
    return response.status(404).json({
      message: "One or more selected quotations could not be found.",
    });
  }

  const result = await copyIntoSavedQuotations(request.auth.userId, quotations);
  return response.status(201).json(result);
}

export async function deleteSavedQuotationHandler(request, response) {
  const id = parseId(request.params.id);
  if (!id) return response.status(400).json({ message: "Quotation ID is invalid." });
  const deleted = await removeSavedQuotation(request.auth.userId, id);
  if (!deleted) return response.status(404).json({ message: "Quotation not found." });
  return response.json({ message: "Quotation deleted." });
}
