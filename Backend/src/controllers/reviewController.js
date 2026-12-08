import {
  createReview as insertReview,
  deactivateReview as deactivateReviewRecord,
  findAdminReviewProduct,
  findPublicReviewProduct,
  getAdminReview as findAdminReview,
  getAdminReviewStats,
  listAdminReviewProducts,
  listAdminReviews as findAdminReviews,
  listPublicReviewProducts,
  listPublicReviews as findPublicReviews,
  updateReview as updateReviewRecord,
} from "../modules/reviewModule.js";
import {
  removeReviewImage,
  removeTemporaryReviewImage,
  verifyReviewImage,
} from "../middleware/reviewUpload.js";

const publicFields = new Set([
  "customerName",
  "customerEmail",
  "customerPhone",
  "showContactDetails",
  "location",
  "productId",
  "rating",
  "title",
  "description",
]);
const adminFields = new Set([
  ...publicFields,
  "status",
  "isFeatured",
  "adminReply",
  "keepImages",
]);
const reviewStatuses = new Set(["Pending", "Approved", "Rejected"]);

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validateText(value, label, maxLength, { required = false } = {}) {
  if (typeof value !== "string") {
    return required ? { error: `${label} is required.` } : { value: "" };
  }
  const clean = value.trim();
  if (required && !clean) return { error: `${label} is required.` };
  if (clean.length > maxLength) {
    return { error: `${label} must be at most ${maxLength} characters.` };
  }
  return { value: clean };
}

function parseRating(value) {
  if (!/^[1-5]$/.test(String(value))) return { error: "Rating must be a whole number from 1 to 5." };
  return { value: Number(value) };
}

function parseFeatured(value) {
  if (value === true || value === "true") return { value: true };
  if (value === false || value === "false") return { value: false };
  return { error: "Featured must be true or false." };
}

function parseKeepImages(value) {
  if (value === undefined) return { value: undefined };
  let parsed = value;
  if (typeof value === "string") {
    try {
      parsed = JSON.parse(value);
    } catch {
      return { error: "Existing review images must contain valid JSON." };
    }
  }
  if (!Array.isArray(parsed) || parsed.length > 5 || parsed.some((image) => typeof image !== "string")) {
    return { error: "Keep up to 5 existing review image paths." };
  }
  if (new Set(parsed).size !== parsed.length) {
    return { error: "An existing review image cannot be kept more than once." };
  }
  return { value: parsed };
}

function validateFields(body, { partial = false, admin = false } = {}) {
  if (!isObject(body)) return { error: "Review fields are required." };
  const allowedFields = admin ? adminFields : publicFields;
  if (Object.keys(body).some((field) => !allowedFields.has(field))) {
    return { error: "The request contains unsupported review fields." };
  }
  if (partial && Object.keys(body).length === 0) {
    return { error: "Provide at least one review field." };
  }

  const fields = {};
  const has = (field) => Object.hasOwn(body, field);

  if (!partial || has("customerName")) {
    const result = validateText(body.customerName, "Customer name", 150, { required: true });
    if (result.error) return result;
    fields.customerName = result.value;
  }
  if (!partial || has("customerEmail")) {
    const result = validateText(body.customerEmail, "Customer email", 254, { required: true });
    if (result.error) return result;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result.value)) {
      return { error: "Enter a valid customer email address." };
    }
    fields.customerEmail = result.value.toLowerCase();
  }
  if (!partial || has("customerPhone")) {
    const result = validateText(body.customerPhone ?? "", "Customer phone", 32);
    if (result.error) return result;
    const digits = result.value.replace(/\D/g, "");
    if (result.value && (!/^\+?[\d\s().-]+$/.test(result.value) || digits.length < 7 || digits.length > 15)) {
      return { error: "Enter a valid customer phone number." };
    }
    fields.customerPhone = result.value;
  }
  if (!partial || has("showContactDetails")) {
    const consent = has("showContactDetails") ? body.showContactDetails : false;
    if (![true, false, "true", "false"].includes(consent)) {
      return { error: "Contact display consent must be true or false." };
    }
    fields.showContactDetails = consent === true || consent === "true";
  }
  if (!partial || has("location")) {
    const result = validateText(body.location ?? "", "Location", 150);
    if (result.error) return result;
    fields.location = result.value;
  }
  if (!partial || has("productId")) {
    const result = validateText(body.productId, "Product", 24, { required: true });
    if (result.error) return result;
    if (!/^PROD\d{5,}$/.test(result.value)) return { error: "Choose a valid product." };
    fields.productId = result.value;
  }
  if (!partial || has("rating")) {
    const result = parseRating(body.rating);
    if (result.error) return result;
    fields.rating = result.value;
  }
  if (!partial || has("title")) {
    const result = validateText(body.title, "Review title", 150, { required: true });
    if (result.error) return result;
    fields.title = result.value;
  }
  if (!partial || has("description")) {
    const result = validateText(body.description, "Review description", 5000, { required: true });
    if (result.error) return result;
    fields.description = result.value;
  }

  if (admin) {
    if (!partial || has("status")) {
      const status = body.status ?? "Pending";
      if (!reviewStatuses.has(status)) return { error: "Review status must be Pending, Approved, or Rejected." };
      fields.status = status;
    }
    if (has("isFeatured")) {
      const featured = parseFeatured(body.isFeatured);
      if (featured.error) return featured;
      fields.isFeatured = featured.value;
    } else if (!partial) {
      fields.isFeatured = false;
    }
    if (!partial || has("adminReply")) {
      const reply = validateText(body.adminReply ?? "", "Admin reply", 3000);
      if (reply.error) return reply;
      fields.adminReply = reply.value || null;
    }
    if (has("keepImages")) {
      const keepImages = parseKeepImages(body.keepImages);
      if (keepImages.error) return keepImages;
      fields.keepImages = keepImages.value;
    }
  }

  return { fields };
}

function parseRowId(value) {
  if (!/^[1-9]\d*$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) ? id : null;
}

async function discardUploads(files) {
  const results = await Promise.allSettled(files.map(removeTemporaryReviewImage));
  for (const result of results) {
    if (result.status === "rejected") {
      console.error("Failed to remove a temporary review upload.", result.reason);
    }
  }
}

async function validateUploads(files) {
  for (const file of files) {
    try {
      await verifyReviewImage(file);
    } catch (error) {
      await discardUploads(files);
      return error.message;
    }
  }
  return null;
}

async function removeUnusedImages(imageUrls) {
  const results = await Promise.allSettled(imageUrls.map(removeReviewImage));
  for (const result of results) {
    if (result.status === "rejected") {
      console.error("Failed to remove an unused review image.", result.reason);
    }
  }
}

export async function listPublicReviews(_request, response) {
  return response.json(await findPublicReviews());
}

export async function listPublicProducts(_request, response) {
  return response.json({ products: await listPublicReviewProducts() });
}

export async function submitCustomerReview(request, response) {
  const files = request.files || [];
  const validation = validateFields(request.body, { admin: false });
  if (validation.error) {
    await discardUploads(files);
    return response.status(400).json({ message: validation.error });
  }
  const product = await findPublicReviewProduct(validation.fields.productId);
  if (!product) {
    await discardUploads(files);
    return response.status(400).json({ message: "Choose an active product." });
  }
  const imageError = await validateUploads(files);
  if (imageError) return response.status(400).json({ message: imageError });

  try {
    await insertReview(product.userId, {
      ...validation.fields,
      productRowId: product.id,
      imageFilenames: files.map((file) => file.filename),
      isFeatured: false,
      status: "Pending",
      adminReply: null,
      createdBy: null,
    });
    return response.status(201).json({
      message: "Thank you. Your review has been submitted for moderation.",
    });
  } catch (error) {
    await discardUploads(files);
    throw error;
  }
}

export async function listAdminReviewProductsHandler(request, response) {
  const products = await listAdminReviewProducts(request.auth.userId);
  return response.json({ products });
}

export async function listAdminReviewsHandler(request, response) {
  const search = typeof request.query.search === "string" ? request.query.search.trim() : "";
  const status = request.query.status || "All";
  const rating = request.query.rating || "All";
  const featured = request.query.featured || "All";
  const active = request.query.active || "Active";

  if (search.length > 100) {
    return response.status(400).json({ message: "Search must be at most 100 characters." });
  }
  if (!["All", ...reviewStatuses].includes(status)) {
    return response.status(400).json({ message: "Review status filter is invalid." });
  }
  if (rating !== "All" && !/^[1-5]$/.test(rating)) {
    return response.status(400).json({ message: "Rating filter must be All or between 1 and 5." });
  }
  if (!["All", "Featured", "Standard"].includes(featured)) {
    return response.status(400).json({ message: "Featured filter is invalid." });
  }
  if (!["All", "Active", "Inactive"].includes(active)) {
    return response.status(400).json({ message: "Active filter is invalid." });
  }

  const [reviews, stats] = await Promise.all([
    findAdminReviews(request.auth.userId, { search, status, rating, featured, active }),
    getAdminReviewStats(request.auth.userId),
  ]);
  return response.json({ reviews, stats });
}

export async function getAdminReviewHandler(request, response) {
  const id = parseRowId(request.params.id);
  if (!id) return response.status(400).json({ message: "Review ID is invalid." });

  const review = await findAdminReview(request.auth.userId, id);
  if (!review) return response.status(404).json({ message: "Review not found." });
  return response.json({ review });
}

export async function createAdminReview(request, response) {
  const files = request.files || [];
  const validation = validateFields(request.body, { admin: true });
  if (validation.error) {
    await discardUploads(files);
    return response.status(400).json({ message: validation.error });
  }
  if (validation.fields.keepImages?.length) {
    await discardUploads(files);
    return response.status(400).json({ message: "A new review cannot retain existing images." });
  }
  if (files.length > 5) {
    await discardUploads(files);
    return response.status(400).json({ message: "Upload up to 5 review images." });
  }

  const product = await findAdminReviewProduct(request.auth.userId, validation.fields.productId);
  if (!product) {
    await discardUploads(files);
    return response.status(400).json({ message: "Choose a product owned by this administrator." });
  }
  const imageError = await validateUploads(files);
  if (imageError) return response.status(400).json({ message: imageError });

  try {
    const review = await insertReview(request.auth.userId, {
      ...validation.fields,
      productRowId: product.id,
      imageFilenames: files.map((file) => file.filename),
      createdBy: request.auth.userId,
    });
    return response.status(201).json({ review });
  } catch (error) {
    await discardUploads(files);
    throw error;
  }
}

export async function updateAdminReview(request, response) {
  const id = parseRowId(request.params.id);
  const files = request.files || [];
  if (!id) {
    await discardUploads(files);
    return response.status(400).json({ message: "Review ID is invalid." });
  }
  const validation = validateFields(request.body, { partial: true, admin: true });
  if (validation.error) {
    await discardUploads(files);
    return response.status(400).json({ message: validation.error });
  }

  const existing = await findAdminReview(request.auth.userId, id);
  if (!existing) {
    await discardUploads(files);
    return response.status(404).json({ message: "Review not found." });
  }
  if (files.length > 5) {
    await discardUploads(files);
    return response.status(400).json({ message: "Upload up to 5 review images." });
  }

  const fields = { ...validation.fields };
  if (fields.productId) {
    const product = await findAdminReviewProduct(request.auth.userId, fields.productId);
    if (!product) {
      await discardUploads(files);
      return response.status(400).json({ message: "Choose a product owned by this administrator." });
    }
    fields.productRowId = product.id;
    delete fields.productId;
  }

  const keepImages = fields.keepImages ?? existing.images;
  if (keepImages.some((image) => !existing.images.includes(image))) {
    await discardUploads(files);
    return response.status(400).json({ message: "An existing image does not belong to this review." });
  }
  if (keepImages.length + files.length > 5) {
    await discardUploads(files);
    return response.status(400).json({ message: "A review can have up to 5 images." });
  }
  const imageError = await validateUploads(files);
  if (imageError) return response.status(400).json({ message: imageError });

  delete fields.keepImages;
  if (Object.hasOwn(validation.fields, "keepImages") || files.length) {
    fields.imageFilenames = [
      ...keepImages.map((image) => image.split("/").pop()),
      ...files.map((file) => file.filename),
    ];
  }

  try {
    const review = await updateReviewRecord(request.auth.userId, id, fields);
    if (!review) {
      await discardUploads(files);
      return response.status(404).json({ message: "Review not found." });
    }
    const retainedImages = new Set(review.images);
    await removeUnusedImages(existing.images.filter((image) => !retainedImages.has(image)));
    return response.json({ review });
  } catch (error) {
    await discardUploads(files);
    throw error;
  }
}

export async function deleteAdminReview(request, response) {
  const id = parseRowId(request.params.id);
  if (!id) return response.status(400).json({ message: "Review ID is invalid." });

  const review = await deactivateReviewRecord(request.auth.userId, id);
  if (!review) return response.status(404).json({ message: "Review not found." });
  return response.json({ review });
}
