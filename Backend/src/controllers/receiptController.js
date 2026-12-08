import { getDocumentProfile } from "../modules/documentProfileModule.js";
import {
  createReceipt as insertReceipt,
  deleteReceipt as removeReceipt,
  listReceipts as findReceipts,
} from "../modules/receiptModule.js";

const receiptFields = new Set([
  "receiptDate",
  "quotationId",
  "customerName",
  "customerAddress",
  "customerMobile",
  "customerEmail",
  "amount",
  "paymentMethod",
  "transactionReference",
  "remarks",
]);
const paymentMethods = new Set([
  "Cash",
  "UPI",
  "Bank Transfer",
  "Card",
  "Cheque",
  "Other",
]);
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

function isValidDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsedDate = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsedDate.getTime()) &&
    parsedDate.toISOString().slice(0, 10) === value;
}

function validateReceipt(body) {
  if (!isObject(body) || Object.keys(body).some((field) => !receiptFields.has(field))) {
    return { error: "Receipt fields are invalid." };
  }

  const customerName = validateText(body.customerName, "Customer name", 150);
  const customerAddress = validateText(body.customerAddress, "Customer address", 1000);
  const customerMobile = validateText(body.customerMobile, "Customer mobile", 32);
  const customerEmail = validateText(body.customerEmail, "Customer email", 254);
  const transactionReference = validateText(
    body.transactionReference,
    "Transaction reference",
    150,
  );
  const remarks = validateText(body.remarks, "Remarks", 1000);
  if (
    customerName.error ||
    customerAddress.error ||
    customerMobile.error ||
    customerEmail.error ||
    transactionReference.error ||
    remarks.error
  ) {
    return {
      error:
        customerName.error ||
        customerAddress.error ||
        customerMobile.error ||
        customerEmail.error ||
        transactionReference.error ||
        remarks.error,
    };
  }
  if (!customerName.value) return { error: "Customer name is required." };
  if (customerEmail.value && !emailPattern.test(customerEmail.value)) {
    return { error: "Customer email address is invalid." };
  }

  if (!isValidDate(body.receiptDate)) {
    return { error: "Receipt date is invalid." };
  }
  const amount = body.amount;
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0 || amount > 100000000000) {
    return { error: "Receipt amount must be greater than zero." };
  }
  if (!paymentMethods.has(body.paymentMethod)) {
    return { error: "Choose a valid payment method." };
  }

  const quotationId = body.quotationId === undefined || body.quotationId === null || body.quotationId === ""
    ? null
    : body.quotationId;
  if (
    quotationId !== null &&
    (!Number.isSafeInteger(quotationId) || quotationId < 1)
  ) {
    return { error: "Linked quotation is invalid." };
  }

  return {
    fields: {
      receiptDate: body.receiptDate,
      quotationId,
      customerName: customerName.value,
      customerAddress: customerAddress.value,
      customerMobile: customerMobile.value,
      customerEmail: customerEmail.value,
      amount: Math.round(amount * 100) / 100,
      paymentMethod: body.paymentMethod,
      transactionReference: transactionReference.value,
      remarks: remarks.value,
    },
  };
}

function parseId(value) {
  if (!/^[1-9]\d*$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) ? id : null;
}

export async function listReceiptsHandler(request, response) {
  const receipts = await findReceipts(request.auth.userId);
  return response.json({ receipts });
}

export async function createReceiptHandler(request, response) {
  const validation = validateReceipt(request.body);
  if (validation.error) return response.status(400).json({ message: validation.error });
  const profile = await getDocumentProfile(request.auth.userId);
  const receipt = await insertReceipt(
    request.auth.userId,
    validation.fields,
    profile,
  );
  if (!receipt) {
    return response.status(404).json({ message: "Linked quotation was not found." });
  }
  return response.status(201).json({ receipt });
}

export async function deleteReceiptHandler(request, response) {
  const id = parseId(request.params.id);
  if (!id) return response.status(400).json({ message: "Receipt ID is invalid." });
  const deleted = await removeReceipt(request.auth.userId, id);
  if (!deleted) return response.status(404).json({ message: "Receipt not found." });
  return response.json({ message: "Receipt deleted." });
}
