import {
  createCategory as insertCategory,
  deleteCategory as deleteCategoryRecord,
  getCategory as findCategory,
  listPublicCategories as findPublicCategories,
  listCategories as findCategories,
  updateCategory as updateCategoryRecord,
} from "../modules/categoryModule.js";
import {
  removeCategoryImage,
  removeTemporaryCategoryImage,
  verifyCategoryImage,
} from "../middleware/categoryUpload.js";

const allowedFields = new Set([
  "slug",
  "name",
  "description",
  "icon",
  "parentId",
  "status",
  "removeImage",
]);
const validIcons = new Set([
  "Package",
  "Boxes",
  "Grid2X2",
  "Layers",
  "ShieldCheck",
  "DoorOpen",
  "Home",
  "Sparkles",
  "PanelsTopLeft",
  "Wrench",
]);
const validStatuses = new Set(["Active", "Inactive"]);
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function parseParentId(value) {
  if (value === undefined || value === null || value === "") return { value: null };
  if (typeof value !== "string" && typeof value !== "number") {
    return { error: "Parent category is invalid." };
  }
  if (!/^[1-9]\d*$/.test(String(value))) return { error: "Parent category is invalid." };
  const id = Number(value);
  if (!Number.isSafeInteger(id)) return { error: "Parent category is invalid." };
  return { value: id };
}

function parseBoolean(value, field) {
  if (value === true || value === "true") return { value: true };
  if (value === false || value === "false" || value === undefined) return { value: false };
  return { error: `${field} must be true or false.` };
}

function validateFields(body) {
  if (!isObject(body)) return { error: "Category fields are required." };
  if (Object.keys(body).some((field) => !allowedFields.has(field))) {
    return { error: "The request contains unsupported category fields." };
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name || name.length > 150) {
    return { error: "Category name is required and must be at most 150 characters." };
  }
  const slug = typeof body.slug === "string" ? body.slug.trim() : "";
  if (!slug || slug.length > 180 || !slugPattern.test(slug)) {
    return { error: "Use a lowercase slug with letters, numbers, and single hyphens." };
  }
  const description =
    typeof body.description === "string" ? body.description.trim() : "";
  if (description.length > 5000) {
    return { error: "Description must be at most 5000 characters." };
  }
  if (typeof body.icon !== "string" || !validIcons.has(body.icon)) {
    return { error: "Choose a valid category icon." };
  }
  if (!validStatuses.has(body.status)) {
    return { error: "Category status must be Active or Inactive." };
  }
  const parent = parseParentId(body.parentId);
  if (parent.error) return parent;
  const removeImage = parseBoolean(body.removeImage, "Image removal");
  if (removeImage.error) return removeImage;

  return {
    fields: {
      name,
      slug,
      description,
      icon: body.icon,
      parentId: parent.value,
      isActive: body.status === "Active",
      removeImage: removeImage.value,
    },
  };
}

function parseRowId(value) {
  if (!/^[1-9]\d*$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) ? id : null;
}

async function discardUpload(file) {
  try {
    await removeTemporaryCategoryImage(file);
  } catch (error) {
    console.error("Failed to remove a temporary category upload.", error);
  }
}

async function validateImageUpload(file) {
  if (!file) return null;
  try {
    await verifyCategoryImage(file);
    return null;
  } catch (error) {
    await discardUpload(file);
    return error.message;
  }
}

async function removeStoredImage(imageUrl) {
  try {
    await removeCategoryImage(imageUrl);
  } catch (error) {
    console.error("Failed to remove an unused category image.", error);
  }
}

async function validateParent(userId, parentId, currentId = null) {
  if (parentId === null) return null;
  const parent = await findCategory(userId, parentId);
  if (!parent) return "Parent category was not found for this administrator.";
  if (currentId === parentId) return "A category cannot be its own parent.";

  if (currentId !== null) {
    const { allCategories } = await findCategories(userId, {
      search: "",
      status: "All",
      parentId: "All",
    });
    const byId = new Map(allCategories.map((category) => [category.id, category]));
    const visited = new Set();
    let current = parent;
    while (current && !visited.has(current.id)) {
      if (current.id === currentId) {
        return "A category cannot be moved beneath one of its descendants.";
      }
      visited.add(current.id);
      current = current.parentId === null ? null : byId.get(current.parentId);
    }
  }
  return null;
}

function handleConflict(error, response) {
  if (error.code === "ER_DUP_ENTRY") {
    response.status(409).json({ message: "That category slug is already in use for this account." });
    return true;
  }
  if (error.code === "CATEGORY_PARENT_CYCLE") {
    response.status(400).json({ message: error.message });
    return true;
  }
  if (
    error.code === "CATEGORY_PARENT_NOT_FOUND" ||
    error.code === "ER_NO_REFERENCED_ROW_2"
  ) {
    response.status(400).json({ message: "Parent category was not found for this administrator." });
    return true;
  }
  return false;
}

export async function listCategories(request, response) {
  const search = typeof request.query.search === "string" ? request.query.search.trim() : "";
  const status = request.query.status || "All";
  const rawParentId = request.query.parentId || "All";
  if (search.length > 100) {
    return response.status(400).json({ message: "Search must be at most 100 characters." });
  }
  if (!["All", ...validStatuses].includes(status)) {
    return response.status(400).json({ message: "Status filter must be All, Active, or Inactive." });
  }
  let parentId = rawParentId;
  if (rawParentId !== "All" && rawParentId !== "Root") {
    const parsedParent = parseParentId(rawParentId);
    if (parsedParent.error) {
      return response.status(400).json({ message: parsedParent.error });
    }
    parentId = parsedParent.value;
  }

  const categories = await findCategories(request.auth.userId, {
    search,
    status,
    parentId,
  });
  return response.json(categories);
}

export async function listPublicCategories(request, response) {
  const search = typeof request.query.search === "string" ? request.query.search.trim() : "";
  const status = request.query.status || "All";
  const rawParentId = request.query.parentId || "All";

  if (search.length > 100) {
    return response.status(400).json({ message: "Search must be at most 100 characters." });
  }
  if (!["All", "Active"].includes(status)) {
    return response.status(400).json({ message: "Public category status must be All or Active." });
  }

  let parentId = rawParentId;
  if (rawParentId !== "All" && rawParentId !== "Root") {
    const parsedParent = parseParentId(rawParentId);
    if (parsedParent.error) {
      return response.status(400).json({ message: parsedParent.error });
    }
    parentId = parsedParent.value;
  }

  const categories = await findPublicCategories({ search, parentId });
  return response.json(categories);
}

export async function getCategory(request, response) {
  const id = parseRowId(request.params.id);
  if (!id) return response.status(400).json({ message: "Category ID is invalid." });

  const category = await findCategory(request.auth.userId, id);
  if (!category) return response.status(404).json({ message: "Category not found." });
  return response.json({ category });
}

export async function createCategory(request, response) {
  const validation = validateFields(request.body);
  if (validation.error) {
    await discardUpload(request.file);
    return response.status(400).json({ message: validation.error });
  }
  if (validation.fields.removeImage) {
    await discardUpload(request.file);
    return response.status(400).json({ message: "A new category cannot remove an image." });
  }
  const parentError = await validateParent(
    request.auth.userId,
    validation.fields.parentId,
  );
  if (parentError) {
    await discardUpload(request.file);
    return response.status(400).json({ message: parentError });
  }
  const imageError = await validateImageUpload(request.file);
  if (imageError) return response.status(400).json({ message: imageError });

  try {
    const category = await insertCategory(request.auth.userId, {
      ...validation.fields,
      imageFilename: request.file?.filename || null,
    });
    return response.status(201).json({ category });
  } catch (error) {
    await discardUpload(request.file);
    if (handleConflict(error, response)) return;
    throw error;
  }
}

export async function updateCategory(request, response) {
  const id = parseRowId(request.params.id);
  if (!id) {
    await discardUpload(request.file);
    return response.status(400).json({ message: "Category ID is invalid." });
  }
  const validation = validateFields(request.body);
  if (validation.error) {
    await discardUpload(request.file);
    return response.status(400).json({ message: validation.error });
  }
  if (validation.fields.removeImage && request.file) {
    await discardUpload(request.file);
    return response.status(400).json({ message: "Choose either a replacement image or image removal." });
  }

  const existing = await findCategory(request.auth.userId, id);
  if (!existing) {
    await discardUpload(request.file);
    return response.status(404).json({ message: "Category not found." });
  }
  const parentError = await validateParent(
    request.auth.userId,
    validation.fields.parentId,
    id,
  );
  if (parentError) {
    await discardUpload(request.file);
    return response.status(400).json({ message: parentError });
  }
  const imageError = await validateImageUpload(request.file);
  if (imageError) return response.status(400).json({ message: imageError });

  const fields = { ...validation.fields };
  delete fields.removeImage;
  if (request.file) fields.imageFilename = request.file.filename;
  else if (validation.fields.removeImage) fields.imageFilename = null;

  try {
    const category = await updateCategoryRecord(request.auth.userId, id, fields);
    if (!category) {
      await discardUpload(request.file);
      return response.status(404).json({ message: "Category not found." });
    }
    if (request.file || validation.fields.removeImage) {
      await removeStoredImage(existing.image);
    }
    return response.json({ category });
  } catch (error) {
    await discardUpload(request.file);
    if (handleConflict(error, response)) return;
    throw error;
  }
}

export async function deleteCategory(request, response) {
  const id = parseRowId(request.params.id);
  if (!id) return response.status(400).json({ message: "Category ID is invalid." });

  const existing = await findCategory(request.auth.userId, id);
  if (!existing) return response.status(404).json({ message: "Category not found." });

  let result;
  try {
    result = await deleteCategoryRecord(request.auth.userId, id);
  } catch (error) {
    if (error.code === "ER_ROW_IS_REFERENCED_2") {
      return response.status(409).json({
        message: "Move or delete this category's subcategories before deleting it.",
      });
    }
    throw error;
  }
  if (result.hasChildren) {
    return response.status(409).json({
      message: "Move or delete this category's subcategories before deleting it.",
    });
  }
  if (!result.deleted) return response.status(404).json({ message: "Category not found." });

  await removeStoredImage(existing.image);
  return response.json({ message: "Category deleted.", categoryId: existing.categoryId });
}
