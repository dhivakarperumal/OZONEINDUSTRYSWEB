import {
  createProduct as insertProduct,
  deleteProduct as deleteProductRecord,
  getProduct as findProduct,
  listPublicProducts as findPublicProducts,
  listProducts as findProducts,
  updateProduct as updateProductRecord,
} from "../modules/productModule.js";
import {
  removeProductImage,
  removeTemporaryProductImage,
  verifyProductImage,
} from "../middleware/productUpload.js";
import { parseDateRangeQuery } from "../modules/dateRange.js";

const allowedFields = new Set([
  "slug",
  "name",
  "category",
  "shortDescription",
  "description",
  "features",
  "specification",
  "applications",
  "advantages",
  "tags",
  "availableColors",
  "sizes",
  "warranty",
  "badge",
  "badgeColor",
  "status",
  "keepCoverImage",
  "keepGalleryImages",
  "keepAdditionalImages",
]);
const badgeColors = new Set([
  "bg-green-700",
  "bg-blue-700",
  "bg-amber-500",
  "bg-purple-700",
  "bg-cyan-700",
  "bg-slate-700",
  "bg-indigo-700",
  "bg-emerald-700",
  "bg-violet-700",
  "bg-pink-700",
  "bg-sky-700",
]);
const statuses = new Set(["Active", "Inactive"]);
const productSlugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function parseJsonField(body, field, fallback) {
  const value = body[field];
  if (value === undefined) return { value: fallback };
  if (typeof value !== "string") return { value };
  try {
    return { value: JSON.parse(value) };
  } catch {
    return { error: `${field} must contain valid JSON.` };
  }
}

function validateString(value, field, maxLength, { required = false } = {}) {
  if (typeof value !== "string") {
    return required ? { error: `${field} is required.` } : { value: "" };
  }
  const clean = value.trim();
  if (required && !clean) return { error: `${field} is required.` };
  if (clean.length > maxLength) {
    return { error: `${field} must be at most ${maxLength} characters.` };
  }
  return { value: clean };
}

function validateStringArray(value, field, { maxItems = 50, maxLength = 250 } = {}) {
  if (!Array.isArray(value) || value.length > maxItems) {
    return { error: `${field} must contain no more than ${maxItems} entries.` };
  }
  const result = [];
  for (const entry of value) {
    if (typeof entry !== "string" || !entry.trim() || entry.trim().length > maxLength) {
      return { error: `Each ${field} entry must contain 1 to ${maxLength} characters.` };
    }
    result.push(entry.trim());
  }
  return { value: result };
}

function validateSpecifications(value) {
  if (!isObject(value) || Object.keys(value).length > 50) {
    return { error: "Specifications must be an object with no more than 50 rows." };
  }
  const specification = {};
  for (const [rawKey, rawValue] of Object.entries(value)) {
    const key = rawKey.trim();
    if (!key || key.length > 100 || typeof rawValue !== "string") {
      return { error: "Each specification needs a key up to 100 characters and a text value." };
    }
    const cleanValue = rawValue.trim();
    if (!cleanValue || cleanValue.length > 500) {
      return { error: "Specification values must contain 1 to 500 characters." };
    }
    if (Object.hasOwn(specification, key)) {
      return { error: "Specification keys must be unique." };
    }
    specification[key] = cleanValue;
  }
  return { value: specification };
}

function parseImageList(value, field) {
  const parsed = parseJsonField({ [field]: value }, field, []);
  if (parsed.error) return parsed;
  if (!Array.isArray(parsed.value) || parsed.value.length > 10) {
    return { error: `${field} must be an array of up to 10 existing image paths.` };
  }
  if (parsed.value.some((entry) => typeof entry !== "string")) {
    return { error: `${field} contains an invalid image path.` };
  }
  return { value: parsed.value };
}

function validateProductFields(body) {
  if (!isObject(body)) return { error: "Product fields are required." };
  if (Object.keys(body).some((field) => !allowedFields.has(field))) {
    return { error: "The request contains unsupported product fields." };
  }

  const name = validateString(body.name, "Product name", 150, { required: true });
  if (name.error) return name;
  const slug = validateString(body.slug, "Slug", 180, { required: true });
  if (slug.error) return slug;
  if (!productSlugPattern.test(slug.value)) {
    return { error: "Slug may contain lowercase letters, numbers, and single hyphens." };
  }
  const category = validateString(body.category, "Category", 100, { required: true });
  if (category.error) return category;
  const shortDescription = validateString(
    body.shortDescription,
    "Short description",
    500,
    { required: true },
  );
  if (shortDescription.error) return shortDescription;
  const description = validateString(body.description, "Full description", 10000, {
    required: true,
  });
  if (description.error) return description;

  const jsonFields = {};
  for (const [field, fallback] of [
    ["features", []],
    ["specification", {}],
    ["applications", []],
    ["advantages", []],
    ["tags", []],
    ["availableColors", []],
  ]) {
    const parsed = parseJsonField(body, field, fallback);
    if (parsed.error) return parsed;
    jsonFields[field] = parsed.value;
  }

  const features = validateStringArray(jsonFields.features, "features");
  if (features.error) return features;
  const applications = validateStringArray(jsonFields.applications, "applications");
  if (applications.error) return applications;
  const advantages = validateStringArray(jsonFields.advantages, "advantages");
  if (advantages.error) return advantages;
  const tags = validateStringArray(jsonFields.tags, "product tags", {
    maxItems: 50,
    maxLength: 80,
  });
  if (tags.error) return tags;
  const availableColors = validateStringArray(jsonFields.availableColors, "availableColors", {
    maxItems: 30,
    maxLength: 80,
  });
  if (availableColors.error) return availableColors;
  const specification = validateSpecifications(jsonFields.specification);
  if (specification.error) return specification;

  const sizes = validateString(body.sizes ?? "", "Sizes", 255);
  if (sizes.error) return sizes;
  const warranty = validateString(body.warranty ?? "", "Warranty", 100);
  if (warranty.error) return warranty;
  const badge = validateString(body.badge ?? "", "Badge name", 80);
  if (badge.error) return badge;
  const badgeColor = body.badgeColor || "bg-slate-700";
  if (typeof badgeColor !== "string" || !badgeColors.has(badgeColor)) {
    return { error: "Choose a valid badge color." };
  }
  if (!statuses.has(body.status)) {
    return { error: "Product status must be Active or Inactive." };
  }

  const keepGalleryImages = parseImageList(body.keepGalleryImages, "keepGalleryImages");
  if (keepGalleryImages.error) return keepGalleryImages;
  const keepAdditionalImages = parseImageList(
    body.keepAdditionalImages,
    "keepAdditionalImages",
  );
  if (keepAdditionalImages.error) return keepAdditionalImages;
  if (body.keepCoverImage !== undefined && typeof body.keepCoverImage !== "string") {
    return { error: "The retained cover image is invalid." };
  }
  const keepCoverImage = body.keepCoverImage?.trim();
  if (keepCoverImage && keepCoverImage.length > 255) {
    return { error: "The retained cover image path is invalid." };
  }

  return {
    fields: {
      name: name.value,
      slug: slug.value,
      category: category.value,
      shortDescription: shortDescription.value,
      description: description.value,
      features: features.value,
      specification: specification.value,
      applications: applications.value,
      advantages: advantages.value,
      tags: tags.value,
      availableColors: availableColors.value,
      sizes: sizes.value,
      warranty: warranty.value,
      badge: badge.value,
      badgeColor,
      isActive: body.status === "Active",
      ...(keepCoverImage !== undefined ? { keepCoverImage } : {}),
      keepGalleryImages: keepGalleryImages.value,
      keepAdditionalImages: keepAdditionalImages.value,
    },
  };
}

function parseRowId(value) {
  if (!/^[1-9]\d*$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) ? id : null;
}

function allUploadedFiles(request) {
  return Object.values(request.files || {}).flat();
}

async function removeTemporaryUploads(files) {
  const results = await Promise.allSettled(
    files.map((file) => removeTemporaryProductImage(file)),
  );
  for (const result of results) {
    if (result.status === "rejected") {
      console.error("Failed to remove a temporary product image.", result.reason);
    }
  }
}

async function validateUploads(files) {
  try {
    await Promise.all(files.map(verifyProductImage));
    return null;
  } catch (error) {
    await removeTemporaryUploads(files);
    return error.message;
  }
}

async function removeUnusedImages(imageUrls) {
  const results = await Promise.allSettled(imageUrls.map(removeProductImage));
  for (const result of results) {
    if (result.status === "rejected") {
      console.error("Failed to remove an unused product image.", result.reason);
    }
  }
}

function fileNames(request, field) {
  return (request.files?.[field] || []).map((file) => file.filename);
}

function uploadedCover(request) {
  return request.files?.coverImage?.[0] || null;
}

function validateKeptImages(requestFields, existing, collection) {
  const retained = requestFields[collection];
  const existingImages =
    collection === "keepGalleryImages"
      ? [...existing.gallery, ...existing.additionalImages]
      : existing.additionalImages;
  if (retained.some((url) => !existingImages.includes(url))) {
    return { error: "The request contains an image that does not belong to this product." };
  }
  return { filenames: retained.map((url) => url.split("/").pop()) };
}

function handleConflict(error, response) {
  if (error.code === "ER_DUP_ENTRY") {
    response.status(409).json({ message: "That product slug is already in use for this account." });
    return true;
  }
  return false;
}

export async function listProducts(request, response) {
  const search = typeof request.query.search === "string" ? request.query.search.trim() : "";
  const category = request.query.category || "All";
  const status = request.query.status || "All";
  const badge = request.query.badge || "All";
  const { dateRange, error } = parseDateRangeQuery(request.query);

  if (error) {
    return response.status(400).json({ message: error });
  }
  if (search.length > 100) {
    return response.status(400).json({ message: "Search must be at most 100 characters." });
  }
  if (typeof category !== "string" || category.length > 100) {
    return response.status(400).json({ message: "Category filter is invalid." });
  }
  if (!["All", ...statuses].includes(status)) {
    return response.status(400).json({ message: "Status filter must be All, Active, or Inactive." });
  }
  if (typeof badge !== "string" || badge.length > 80) {
    return response.status(400).json({ message: "Badge filter is invalid." });
  }

  const result = await findProducts(request.auth.userId, {
    search,
    category,
    status,
    badge,
    dateRange,
  });
  return response.json(result);
}

export async function listPublicProducts(_request, response) {
  return response.json(await findPublicProducts());
}

export async function getProduct(request, response) {
  const id = parseRowId(request.params.id);
  if (!id) return response.status(400).json({ message: "Product ID is invalid." });

  const product = await findProduct(request.auth.userId, id);
  if (!product) return response.status(404).json({ message: "Product not found." });
  return response.json({ product });
}

export async function createProduct(request, response) {
  const files = allUploadedFiles(request);
  const validation = validateProductFields(request.body);
  if (validation.error) {
    await removeTemporaryUploads(files);
    return response.status(400).json({ message: validation.error });
  }

  const cover = uploadedCover(request);
  if (!cover) {
    await removeTemporaryUploads(files);
    return response.status(400).json({ message: "A cover image is required." });
  }
  const imageError = await validateUploads(files);
  if (imageError) return response.status(400).json({ message: imageError });

  try {
    const product = await insertProduct(request.auth.userId, {
      ...validation.fields,
      coverImageFilename: cover.filename,
      galleryImageFilenames: fileNames(request, "galleryImages"),
      additionalImageFilenames: fileNames(request, "additionalImages"),
    });
    return response.status(201).json({ product });
  } catch (error) {
    await removeTemporaryUploads(files);
    if (handleConflict(error, response)) return;
    throw error;
  }
}

export async function updateProduct(request, response) {
  const id = parseRowId(request.params.id);
  const files = allUploadedFiles(request);
  if (!id) {
    await removeTemporaryUploads(files);
    return response.status(400).json({ message: "Product ID is invalid." });
  }

  const validation = validateProductFields(request.body);
  if (validation.error) {
    await removeTemporaryUploads(files);
    return response.status(400).json({ message: validation.error });
  }
  const existing = await findProduct(request.auth.userId, id);
  if (!existing) {
    await removeTemporaryUploads(files);
    return response.status(404).json({ message: "Product not found." });
  }

  const keepCoverImage = validation.fields.keepCoverImage;
  const existingImageUrls = new Set([
    existing.coverImage,
    ...existing.gallery,
    ...existing.additionalImages,
  ]);
  if (keepCoverImage && !existingImageUrls.has(keepCoverImage)) {
    await removeTemporaryUploads(files);
    return response.status(400).json({
      message: "The retained cover image does not belong to this product.",
    });
  }

  const keptGallery = validateKeptImages(
    validation.fields,
    existing,
    "keepGalleryImages",
  );
  const keptAdditional = validateKeptImages(
    validation.fields,
    existing,
    "keepAdditionalImages",
  );
  if (keptGallery.error || keptAdditional.error) {
    await removeTemporaryUploads(files);
    return response.status(400).json({
      message: keptGallery.error || keptAdditional.error,
    });
  }

  const cover = uploadedCover(request);
  if (!cover && keepCoverImage === "") {
    await removeTemporaryUploads(files);
    return response.status(400).json({
      message: "Keep or upload a main product image.",
    });
  }
  if (
    keepCoverImage &&
    [
      ...validation.fields.keepGalleryImages,
      ...validation.fields.keepAdditionalImages,
    ].includes(keepCoverImage)
  ) {
    await removeTemporaryUploads(files);
    return response.status(400).json({
      message: "The main product image cannot also be a gallery image.",
    });
  }

  const imageError = await validateUploads(files);
  if (imageError) return response.status(400).json({ message: imageError });

  const retainedGalleryFilenames = [
    ...keptGallery.filenames,
    ...fileNames(request, "galleryImages"),
  ];
  const retainedAdditionalFilenames = [
    ...keptAdditional.filenames,
    ...fileNames(request, "additionalImages"),
  ];
  const {
    keepCoverImage: _keepCoverImage,
    keepGalleryImages: _keepGalleryImages,
    keepAdditionalImages: _keepAdditionalImages,
    ...productFields
  } = validation.fields;
  const fields = {
    ...productFields,
    coverImageFilename:
      cover?.filename ||
      (keepCoverImage || existing.coverImage).split("/").pop(),
    galleryImageFilenames: retainedGalleryFilenames,
    additionalImageFilenames: retainedAdditionalFilenames,
  };

  try {
    const product = await updateProductRecord(request.auth.userId, id, fields);
    if (!product) {
      await removeTemporaryUploads(files);
      return response.status(404).json({ message: "Product not found." });
    }

    const retainedUrls = new Set([
      product.coverImage,
      ...product.gallery,
      ...product.additionalImages,
    ]);
    const oldImageUrls = [
      existing.coverImage,
      ...existing.gallery,
      ...existing.additionalImages,
    ];
    await removeUnusedImages(oldImageUrls.filter((url) => !retainedUrls.has(url)));
    return response.json({ product });
  } catch (error) {
    await removeTemporaryUploads(files);
    if (handleConflict(error, response)) return;
    throw error;
  }
}

export async function deleteProduct(request, response) {
  const id = parseRowId(request.params.id);
  if (!id) return response.status(400).json({ message: "Product ID is invalid." });

  const product = await deleteProductRecord(request.auth.userId, id);
  if (!product) return response.status(404).json({ message: "Product not found." });

  const imageUrls = new Set([
    product.coverImage,
    ...product.gallery,
    ...product.additionalImages,
  ]);
  await removeUnusedImages([...imageUrls]);
  return response.json({ message: "Product permanently deleted." });
}
