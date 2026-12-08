import {
  createContactInquiry,
  listContactInquiries,
} from "../modules/contactModule.js";

const allowedFields = new Set(["name", "email", "phone", "subject", "message"]);
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validateInquiry(body) {
  if (!isObject(body) || Object.keys(body).some((field) => !allowedFields.has(field))) {
    return { error: "Contact form fields are invalid." };
  }

  const fields = {};
  for (const [field, maxLength] of [
    ["name", 150],
    ["email", 254],
    ["phone", 32],
    ["subject", 150],
    ["message", 1000],
  ]) {
    const value = body[field] === undefined && field === "phone" ? "" : body[field];
    if (typeof value !== "string" || value.trim().length > maxLength) {
      return { error: `${field} must be a string of at most ${maxLength} characters.` };
    }
    fields[field] = value.trim();
  }

  if (!fields.name) return { error: "Name is required." };
  if (!emailPattern.test(fields.email)) return { error: "A valid email address is required." };
  if (!fields.subject) return { error: "Subject is required." };
  if (!fields.message) return { error: "Message is required." };
  return { fields };
}

export async function submitContactInquiry(request, response) {
  const validation = validateInquiry(request.body);
  if (validation.error) {
    return response.status(400).json({ message: validation.error });
  }

  const { id, customerStatus } = await createContactInquiry(validation.fields);
  return response.status(201).json({
    id,
    customerStatus,
    message: "Your enquiry has been received.",
  });
}

export async function getContactInquiries(_request, response) {
  const inquiries = await listContactInquiries();
  return response.json({ inquiries });
}
