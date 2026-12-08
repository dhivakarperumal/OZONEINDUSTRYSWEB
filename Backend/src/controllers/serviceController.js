import {
  createService as insertService,
  deleteService as deleteServiceRecord,
  getService as findService,
  listPublicServices as findPublicServices,
  listServices as findServices,
  updateService as updateServiceRecord,
} from "../modules/serviceModule.js";

const allowedFields = new Set(["title", "icon", "description", "items", "status"]);
const allowedIcons = new Set([
  "BadgeCheck",
  "Cog",
  "Drill",
  "Hammer",
  "Home",
  "PanelsTopLeft",
  "PackageCheck",
  "ShieldCheck",
  "Sparkles",
  "Wrench",
]);
const validStatuses = new Set(["Active", "Inactive"]);

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validateFields(body, { partial = false } = {}) {
  if (!isObject(body)) return { error: "A JSON object is required." };
  if (Object.keys(body).some((field) => !allowedFields.has(field))) {
    return { error: "Only title, icon, description, items, and status are accepted." };
  }
  if (partial && Object.keys(body).length === 0) {
    return { error: "At least one service field is required." };
  }

  const fields = {};
  const has = (field) => Object.hasOwn(body, field);

  if (!partial || has("title")) {
    if (typeof body.title !== "string" || !body.title.trim() || body.title.trim().length > 150) {
      return { error: "Title is required and must be at most 150 characters." };
    }
    fields.title = body.title.trim();
  }

  if (!partial || has("icon")) {
    if (typeof body.icon !== "string" || !allowedIcons.has(body.icon)) {
      return { error: "Choose a valid service icon." };
    }
    fields.icon = body.icon;
  }

  if (!partial || has("description")) {
    if (
      typeof body.description !== "string" ||
      !body.description.trim() ||
      body.description.trim().length > 5000
    ) {
      return { error: "Description is required and must be at most 5000 characters." };
    }
    fields.description = body.description.trim();
  }

  if (has("items")) {
    if (!Array.isArray(body.items) || body.items.length > 30) {
      return { error: "Items must be an array containing no more than 30 entries." };
    }
    const items = [];
    for (const item of body.items) {
      if (typeof item !== "string" || !item.trim() || item.trim().length > 200) {
        return { error: "Each item must contain 1 to 200 characters." };
      }
      items.push(item.trim());
    }
    fields.items = items;
  } else if (!partial) {
    fields.items = [];
  }

  if (has("status")) {
    if (typeof body.status !== "string" || !validStatuses.has(body.status)) {
      return { error: "Status must be Active or Inactive." };
    }
    fields.status = body.status;
  } else if (!partial) {
    fields.status = "Active";
  }

  return { fields };
}

function parseRowId(value) {
  if (!/^[1-9]\d*$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) ? id : null;
}

export async function listServices(request, response) {
  const search = typeof request.query.search === "string" ? request.query.search.trim() : "";
  const status = request.query.status || "All";
  if (search.length > 100) {
    return response.status(400).json({ message: "Search must be at most 100 characters." });
  }
  if (!validStatuses.has(status) && status !== "All") {
    return response.status(400).json({ message: "Status must be All, Active, or Inactive." });
  }

  const services = await findServices(request.auth.userId, { search, status });
  return response.json({ services });
}

export async function listPublicServices(_request, response) {
  const services = await findPublicServices();
  return response.json({ services });
}

export async function getService(request, response) {
  const id = parseRowId(request.params.id);
  if (!id) return response.status(400).json({ message: "Service ID is invalid." });

  const service = await findService(request.auth.userId, id);
  if (!service) return response.status(404).json({ message: "Service not found." });
  return response.json({ service });
}

export async function createService(request, response) {
  const validation = validateFields(request.body);
  if (validation.error) return response.status(400).json({ message: validation.error });

  const service = await insertService(request.auth.userId, validation.fields);
  return response.status(201).json({ service });
}

export async function updateService(request, response) {
  const id = parseRowId(request.params.id);
  if (!id) return response.status(400).json({ message: "Service ID is invalid." });

  const validation = validateFields(request.body, { partial: true });
  if (validation.error) return response.status(400).json({ message: validation.error });

  const service = await updateServiceRecord(request.auth.userId, id, validation.fields);
  if (!service) return response.status(404).json({ message: "Service not found." });
  return response.json({ service });
}

export async function deleteService(request, response) {
  const id = parseRowId(request.params.id);
  if (!id) return response.status(400).json({ message: "Service ID is invalid." });

  const deleted = await deleteServiceRecord(request.auth.userId, id);
  if (!deleted) return response.status(404).json({ message: "Service not found." });
  return response.json({ message: "Service deleted." });
}
