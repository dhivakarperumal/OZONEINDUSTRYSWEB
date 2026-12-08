import {
  createGallery as insertGallery,
  deleteGallery as deleteGalleryRecord,
  getGallery as findGallery,
  listPublicGallery as findPublicGallery,
  listGallery as findGalleryItems,
  updateGallery as updateGalleryRecord,
} from "../modules/galleryModule.js";
import {
  removeGalleryImage,
  removeTemporaryGalleryImage,
  verifyGalleryImage,
} from "../middleware/galleryUpload.js";

const allowedFields = new Set(["title", "category", "featured", "span", "status"]);
const validSpans = new Set(["default", "wide", "tall", "large"]);
const validStatuses = new Set(["Active", "Inactive"]);

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function parseFeatured(value) {
  if (value === "true" || value === "Yes" || value === true) return true;
  if (value === "false" || value === "No" || value === false) return false;
  return null;
}

function validateFields(body, { partial = false, allowEmpty = false } = {}) {
  if (!isObject(body)) return { error: "Gallery fields are required." };
  if (Object.keys(body).some((field) => !allowedFields.has(field))) {
    return { error: "Only title, category, featured, span, and status are accepted." };
  }
  if (partial && !allowEmpty && Object.keys(body).length === 0) {
    return { error: "Provide at least one gallery field or replacement image." };
  }

  const fields = {};
  const has = (field) => Object.hasOwn(body, field);

  if (!partial || has("title")) {
    if (typeof body.title !== "string" || !body.title.trim() || body.title.trim().length > 150) {
      return { error: "Title is required and must be at most 150 characters." };
    }
    fields.title = body.title.trim();
  }

  if (!partial || has("category")) {
    if (
      typeof body.category !== "string" ||
      !body.category.trim() ||
      body.category.trim().length > 100
    ) {
      return { error: "Category is required and must be at most 100 characters." };
    }
    fields.category = body.category.trim();
  }

  if (has("featured")) {
    const featured = parseFeatured(body.featured);
    if (featured === null) return { error: "Featured must be Yes or No." };
    fields.featured = featured;
  } else if (!partial) {
    fields.featured = false;
  }

  if (has("span")) {
    if (typeof body.span !== "string" || !validSpans.has(body.span)) {
      return { error: "Choose a valid gallery layout span." };
    }
    fields.span = body.span;
  } else if (!partial) {
    fields.span = "default";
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

async function discardUpload(file) {
  try {
    await removeTemporaryGalleryImage(file);
  } catch (error) {
    console.error("Failed to remove a temporary gallery upload.", error);
  }
}

async function validateImageUpload(file) {
  if (!file) return null;
  try {
    await verifyGalleryImage(file);
    return null;
  } catch (error) {
    await discardUpload(file);
    return error.message;
  }
}

async function removeReplacedImage(imageUrl) {
  try {
    await removeGalleryImage(imageUrl);
  } catch (error) {
    console.error("Failed to remove the replaced gallery image.", error);
  }
}

export async function listGallery(request, response) {
  const search = typeof request.query.search === "string" ? request.query.search.trim() : "";
  const category = request.query.category || "All";
  const featured = request.query.featured || "All";
  const status = request.query.status || "All";

  if (search.length > 100) {
    return response.status(400).json({ message: "Search must be at most 100 characters." });
  }
  if (typeof category !== "string" || category.length > 100) {
    return response.status(400).json({ message: "Category filter is invalid." });
  }
  if (!["All", "Yes", "No"].includes(featured)) {
    return response.status(400).json({ message: "Featured filter must be All, Yes, or No." });
  }
  if (!["All", ...validStatuses].includes(status)) {
    return response.status(400).json({ message: "Status filter must be All, Active, or Inactive." });
  }

  const gallery = await findGalleryItems(request.auth.userId, {
    search,
    category,
    featured,
    status,
  });
  return response.json({ gallery });
}

export async function listPublicGallery(request, response) {
  const search = typeof request.query.search === "string" ? request.query.search.trim() : "";
  const category = request.query.category || "All";
  const featured = request.query.featured || "All";
  const status = request.query.status || "Active";

  if (search.length > 100) {
    return response.status(400).json({ message: "Search must be at most 100 characters." });
  }
  if (typeof category !== "string" || category.length > 100) {
    return response.status(400).json({ message: "Category filter is invalid." });
  }
  if (!["All", "Yes", "No"].includes(featured)) {
    return response.status(400).json({ message: "Featured filter must be All, Yes, or No." });
  }
  if (!["All", "Active"].includes(status)) {
    return response.status(400).json({ message: "Public gallery status must be All or Active." });
  }

  const gallery = await findPublicGallery({ search, category, featured });
  return response.json({ gallery });
}

export async function getGallery(request, response) {
  const id = parseRowId(request.params.id);
  if (!id) return response.status(400).json({ message: "Gallery ID is invalid." });

  const gallery = await findGallery(request.auth.userId, id);
  if (!gallery) return response.status(404).json({ message: "Gallery image not found." });
  return response.json({ gallery });
}

export async function createGallery(request, response) {
  const validation = validateFields(request.body);
  if (validation.error) {
    await discardUpload(request.file);
    return response.status(400).json({ message: validation.error });
  }
  if (!request.file) {
    return response.status(400).json({ message: "An image file is required." });
  }

  const imageError = await validateImageUpload(request.file);
  if (imageError) return response.status(400).json({ message: imageError });

  try {
    const gallery = await insertGallery(request.auth.userId, {
      ...validation.fields,
      imageFilename: request.file.filename,
    });
    return response.status(201).json({ gallery });
  } catch (error) {
    await discardUpload(request.file);
    throw error;
  }
}

export async function updateGallery(request, response) {
  const id = parseRowId(request.params.id);
  if (!id) {
    await discardUpload(request.file);
    return response.status(400).json({ message: "Gallery ID is invalid." });
  }

  const validation = validateFields(request.body, {
    partial: true,
    allowEmpty: Boolean(request.file),
  });
  if (validation.error) {
    await discardUpload(request.file);
    return response.status(400).json({ message: validation.error });
  }

  const existing = await findGallery(request.auth.userId, id);
  if (!existing) {
    await discardUpload(request.file);
    return response.status(404).json({ message: "Gallery image not found." });
  }

  const imageError = await validateImageUpload(request.file);
  if (imageError) return response.status(400).json({ message: imageError });

  const fields = { ...validation.fields };
  if (request.file) fields.imageFilename = request.file.filename;

  try {
    const gallery = await updateGalleryRecord(request.auth.userId, id, fields);
    if (!gallery) {
      await discardUpload(request.file);
      return response.status(404).json({ message: "Gallery image not found." });
    }
    if (request.file) await removeReplacedImage(existing.image);
    return response.json({ gallery });
  } catch (error) {
    await discardUpload(request.file);
    throw error;
  }
}

export async function deleteGallery(request, response) {
  const id = parseRowId(request.params.id);
  if (!id) return response.status(400).json({ message: "Gallery ID is invalid." });

  const gallery = await deleteGalleryRecord(request.auth.userId, id);
  if (!gallery) return response.status(404).json({ message: "Gallery image not found." });
  await removeGalleryImage(gallery.image);
  return response.json({ message: "Gallery image deleted.", galleryId: gallery.galleryId });
}
