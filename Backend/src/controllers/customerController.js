import {
  createCustomer as insertCustomer,
  deleteCustomer as removeCustomer,
  getCustomer as findCustomer,
  listCustomers as findCustomers,
  updateCustomer as updateCustomerRecord,
} from "../modules/customerModule.js";
import { parseDateRangeQuery } from "../modules/dateRange.js";
import { isValidGstin, normalizeGstin } from "../modules/gstinValidation.js";

const allowedFields = new Set([
  "customerName",
  "mobileNumber",
  "alternateMobileNumber",
  "email",
  "gstNumber",
  "fullAddress",
  "doorNumber",
  "streetName",
  "areaLocality",
  "city",
  "district",
  "state",
  "country",
  "notes",
  "status",
]);
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const mobilePattern = /^\d{10}$/;
const customerStatuses = new Set(["Active", "Inactive"]);

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function parseCustomerId(value) {
  return /^CUS\d{4,}$/.test(value) ? value : null;
}

function validateString(body, field, maxLength, fallback = "") {
  const value = body[field] === undefined ? fallback : body[field];
  if (typeof value !== "string" || value.trim().length > maxLength) {
    return { error: `${field} must be a string of at most ${maxLength} characters.` };
  }
  return { value: value.trim() };
}

function validateCustomer(body) {
  if (!isObject(body) || Object.keys(body).some((field) => !allowedFields.has(field))) {
    return { error: "Customer fields are invalid." };
  }

  const specs = {
    customerName: 150,
    mobileNumber: 10,
    alternateMobileNumber: 10,
    email: 254,
    gstNumber: 15,
    fullAddress: 1000,
    doorNumber: 80,
    streetName: 150,
    areaLocality: 150,
    city: 100,
    district: 100,
    state: 100,
    country: 100,
    notes: 5000,
  };
  const fields = {};

  for (const [field, maxLength] of Object.entries(specs)) {
    const fallback =
      field === "state" ? "Tamil Nadu" :
      field === "country" ? "India" :
      "";
    const validated = validateString(body, field, maxLength, fallback);
    if (validated.error) return validated;
    fields[field] = validated.value;
  }

  if (!fields.customerName) return { error: "Customer name is required." };
  if (!mobilePattern.test(fields.mobileNumber)) {
    return { error: "Mobile number must contain exactly 10 digits." };
  }
  if (fields.alternateMobileNumber && !mobilePattern.test(fields.alternateMobileNumber)) {
    return { error: "Alternate mobile number must contain exactly 10 digits." };
  }
  if (fields.email && !emailPattern.test(fields.email)) {
    return { error: "Email address is invalid." };
  }
  fields.gstNumber = normalizeGstin(fields.gstNumber);
  if (fields.gstNumber && !isValidGstin(fields.gstNumber)) {
    return { error: "GST number must be a valid 15-character GSTIN." };
  }

  const status = body.status === undefined ? "Active" : body.status;
  if (!customerStatuses.has(status)) {
    return { error: "Customer status must be Active or Inactive." };
  }
  fields.status = status;
  fields.email = fields.email || null;
  return { fields };
}

function handleDuplicateMobile(error, response) {
  if (error.code !== "ER_DUP_ENTRY") return false;
  response.status(409).json({
    message: "A customer with this mobile number already exists in your shop.",
  });
  return true;
}

export async function listCustomersHandler(request, response) {
  const search = typeof request.query.search === "string" ? request.query.search.trim() : "";
  const status = request.query.status || "All";
  const { dateRange, error } = parseDateRangeQuery(request.query);

  if (error) {
    return response.status(400).json({ message: error });
  }
  if (search.length > 100) {
    return response.status(400).json({ message: "Search must be at most 100 characters." });
  }
  if (typeof status !== "string" || !["All", ...customerStatuses].includes(status)) {
    return response.status(400).json({ message: "Customer status filter is invalid." });
  }

  const customers = await findCustomers(request.auth.userId, {
    search,
    status,
    dateRange,
  });
  return response.json({ customers });
}

export async function getCustomerHandler(request, response) {
  const customerId = parseCustomerId(request.params.id);
  if (!customerId) return response.status(400).json({ message: "Customer ID is invalid." });

  const customer = await findCustomer(request.auth.userId, customerId);
  if (!customer) return response.status(404).json({ message: "Customer not found." });
  return response.json({ customer });
}

export async function createCustomerHandler(request, response) {
  const validation = validateCustomer(request.body);
  if (validation.error) return response.status(400).json({ message: validation.error });

  try {
    const customer = await insertCustomer(request.auth.userId, validation.fields);
    return response.status(201).json({ customer });
  } catch (error) {
    if (handleDuplicateMobile(error, response)) return;
    throw error;
  }
}

export async function updateCustomerHandler(request, response) {
  const customerId = parseCustomerId(request.params.id);
  if (!customerId) return response.status(400).json({ message: "Customer ID is invalid." });
  const validation = validateCustomer(request.body);
  if (validation.error) return response.status(400).json({ message: validation.error });

  try {
    const customer = await updateCustomerRecord(
      request.auth.userId,
      customerId,
      validation.fields,
    );
    if (!customer) return response.status(404).json({ message: "Customer not found." });
    return response.json({ customer });
  } catch (error) {
    if (handleDuplicateMobile(error, response)) return;
    throw error;
  }
}

export async function deleteCustomerHandler(request, response) {
  const customerId = parseCustomerId(request.params.id);
  if (!customerId) return response.status(400).json({ message: "Customer ID is invalid." });

  const customer = await removeCustomer(request.auth.userId, customerId);
  if (!customer) return response.status(404).json({ message: "Customer not found." });
  return response.json({ message: "Customer deleted." });
}
