import { database } from "../config/database.js";

const reviewFields = `
  r.id,
  r.review_id AS reviewId,
  r.user_id AS userId,
  r.product_row_id AS productRowId,
  p.product_id AS productId,
  p.name AS productName,
  r.customer_name AS customerName,
  r.customer_email AS customerEmail,
  r.customer_phone AS customerPhone,
  r.show_contact_details AS showContactDetailsValue,
  r.location,
  r.rating,
  r.title,
  r.description,
  r.image_filenames AS imageFilenames,
  r.is_verified_purchase AS isVerifiedPurchaseValue,
  r.is_featured AS isFeaturedValue,
  r.status,
  r.admin_reply AS adminReply,
  r.is_active AS isActiveValue,
  r.created_by AS createdBy,
  r.created_at AS createdAt,
  r.updated_by AS updatedBy,
  r.updated_at AS updatedAt
`;

function parseImages(value) {
  if (Array.isArray(value)) return value;
  if (typeof value !== "string") return [];
  return JSON.parse(value);
}

function normalizeReview(row) {
  if (!row) return null;
  const { imageFilenames, ...review } = row;
  const storedImages = parseImages(imageFilenames);
  return {
    ...review,
    productRowId: Number(row.productRowId),
    rating: Number(row.rating),
    isVerifiedPurchase: Boolean(row.isVerifiedPurchaseValue),
    isFeatured: Boolean(row.isFeaturedValue),
    showContactDetails: Boolean(row.showContactDetailsValue),
    isActive: Boolean(row.isActiveValue),
    images: storedImages.map((filename) => `/uploads/reviews/${filename}`),
  };
}

async function findReview(userId, rowId, connection = database) {
  const [rows] = await connection.execute(
    `SELECT ${reviewFields}
     FROM reviews r
     JOIN products p ON p.id = r.product_row_id
     WHERE r.id = ? AND r.user_id = ?
     LIMIT 1`,
    [rowId, userId],
  );
  return normalizeReview(rows[0]);
}

export async function listAdminReviewProducts(userId) {
  const [rows] = await database.execute(
    `SELECT product_id AS productId, name, is_active AS isActiveValue
     FROM products
     WHERE user_id = ? AND product_id IS NOT NULL
     ORDER BY name`,
    [userId],
  );
  return rows.map((row) => ({ ...row, isActive: Boolean(row.isActiveValue) }));
}

export async function findAdminReviewProduct(userId, productId) {
  const [rows] = await database.execute(
    `SELECT id, product_id AS productId, name, user_id AS userId
     FROM products
     WHERE user_id = ? AND product_id = ?
     LIMIT 1`,
    [userId, productId],
  );
  return rows[0] || null;
}

export async function findPublicReviewProduct(productId) {
  const [rows] = await database.execute(
    `SELECT id, product_id AS productId, name, user_id AS userId
     FROM products
     WHERE product_id = ? AND is_active = 1
     LIMIT 1`,
    [productId],
  );
  return rows[0] || null;
}

export async function listPublicReviewProducts() {
  const [rows] = await database.execute(
    `SELECT product_id AS productId, name
     FROM products
     WHERE is_active = 1 AND product_id IS NOT NULL
     ORDER BY name
     LIMIT 500`,
  );
  return rows;
}

export async function listAdminReviews(userId, filters) {
  const conditions = ["r.user_id = ?"];
  const values = [userId];

  if (filters.status !== "All") {
    conditions.push("r.status = ?");
    values.push(filters.status);
  }
  if (filters.rating !== "All") {
    conditions.push("r.rating = ?");
    values.push(Number(filters.rating));
  }
  if (filters.featured !== "All") {
    conditions.push("r.is_featured = ?");
    values.push(filters.featured === "Featured" ? 1 : 0);
  }
  if (filters.active !== "All") {
    conditions.push("r.is_active = ?");
    values.push(filters.active === "Active" ? 1 : 0);
  }
  if (filters.search) {
    const term = `%${filters.search}%`;
    conditions.push(
      "(r.review_id LIKE ? OR r.customer_name LIKE ? OR r.customer_email LIKE ? OR r.title LIKE ? OR r.description LIKE ? OR p.name LIKE ?)",
    );
    values.push(term, term, term, term, term, term);
  }

  const [rows] = await database.execute(
    `SELECT ${reviewFields}
     FROM reviews r
     JOIN products p ON p.id = r.product_row_id
     WHERE ${conditions.join(" AND ")}
     ORDER BY r.created_at DESC, r.id DESC`,
    values,
  );
  return rows.map(normalizeReview);
}

export async function getAdminReviewStats(userId) {
  const [rows] = await database.execute(
    `SELECT
       COUNT(*) AS totalReviews,
       AVG(CASE WHEN status = 'Approved' THEN rating END) AS averageRating,
       SUM(status = 'Approved' AND rating = 5) AS fiveStarReviews,
       SUM(status = 'Pending') AS pendingReviews,
       SUM(status = 'Approved') AS approvedReviews,
       SUM(status = 'Rejected') AS rejectedReviews
     FROM reviews
     WHERE user_id = ? AND is_active = 1`,
    [userId],
  );
  const stats = rows[0];
  return {
    totalReviews: Number(stats.totalReviews || 0),
    averageRating: Number(stats.averageRating || 0),
    fiveStarReviews: Number(stats.fiveStarReviews || 0),
    pendingReviews: Number(stats.pendingReviews || 0),
    approvedReviews: Number(stats.approvedReviews || 0),
    rejectedReviews: Number(stats.rejectedReviews || 0),
  };
}

export async function getAdminReview(userId, rowId) {
  return findReview(userId, rowId);
}

function maskPublicEmail(email) {
  const [localPart, domain, extra] = email.split("@");
  if (!localPart || !domain || extra) return "";

  const maskedLocalPart = `${localPart[0]}${"*".repeat(
    Math.max(3, Math.min(localPart.length - 1, 6)),
  )}`;
  return `${maskedLocalPart}@${domain}`;
}

function maskPublicPhone(phone) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 7) return "";

  return `${"*".repeat(Math.max(3, digits.length - 4))}${digits.slice(-4)}`;
}

export async function listPublicReviews() {
  const [rows] = await database.execute(
    `SELECT
       r.review_id AS reviewId,
       p.product_id AS productId,
       p.name AS productName,
       r.customer_name AS customerName,
       r.customer_email AS customerEmail,
       r.customer_phone AS customerPhone,
       r.show_contact_details AS showContactDetailsValue,
       r.location,
       r.rating,
       r.title,
       r.description,
       r.image_filenames AS imageFilenames,
       r.is_verified_purchase AS isVerifiedPurchaseValue,
       r.is_featured AS isFeaturedValue,
       r.admin_reply AS adminReply,
       r.created_at AS createdAt
     FROM reviews r
     JOIN products p ON p.id = r.product_row_id
     WHERE r.status = 'Approved' AND r.is_active = 1
     ORDER BY r.is_featured DESC, r.created_at DESC, r.id DESC
     LIMIT 100`,
  );
  const reviews = rows.map((row) => {
    const {
      customerEmail,
      customerPhone,
      imageFilenames,
      showContactDetailsValue,
      ...review
    } = row;
    const contactDisplayAllowed = Boolean(showContactDetailsValue);
    return {
      ...review,
      customerEmail: contactDisplayAllowed
        ? customerEmail
        : maskPublicEmail(customerEmail),
      customerPhone: contactDisplayAllowed
        ? customerPhone
        : maskPublicPhone(customerPhone),
      rating: Number(row.rating),
      isVerifiedPurchase: Boolean(row.isVerifiedPurchaseValue),
      isFeatured: Boolean(row.isFeaturedValue),
      images: parseImages(imageFilenames).map((filename) => `/uploads/reviews/${filename}`),
    };
  });
  const [summaryRows] = await database.execute(
    `SELECT COUNT(*) AS totalReviews, AVG(rating) AS averageRating
     FROM reviews
     WHERE status = 'Approved' AND is_active = 1`,
  );
  const summary = summaryRows[0];
  return {
    featured: reviews.filter((review) => review.isFeatured),
    reviews: reviews.filter((review) => !review.isFeatured),
    ratingSummary: {
      totalReviews: Number(summary.totalReviews || 0),
      averageRating: Number(summary.averageRating || 0),
    },
  };
}

export async function createReview(userId, fields) {
  const connection = await database.getConnection();
  let transactionStarted = false;
  try {
    await connection.beginTransaction();
    transactionStarted = true;
    const [result] = await connection.execute(
      `INSERT INTO reviews (
        review_id, user_id, product_row_id, customer_name, customer_email,
        customer_phone, show_contact_details, location, rating, title, description, image_filenames,
        is_verified_purchase, is_featured, status, admin_reply, is_active, created_by
      ) VALUES (NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, 1, ?)`,
      [
        userId,
        fields.productRowId,
        fields.customerName,
        fields.customerEmail,
        fields.customerPhone,
        fields.showContactDetails ? 1 : 0,
        fields.location,
        fields.rating,
        fields.title,
        fields.description,
        JSON.stringify(fields.imageFilenames),
        fields.isFeatured ? 1 : 0,
        fields.status,
        fields.adminReply,
        fields.createdBy || null,
      ],
    );

    const id = result.insertId;
    const reviewId = `REV${String(id).padStart(5, "0")}`;
    await connection.execute(
      "UPDATE reviews SET review_id = ? WHERE id = ? AND user_id = ?",
      [reviewId, id, userId],
    );

    const review = await findReview(userId, id, connection);
    if (!review) throw new Error("Created review could not be loaded.");
    await connection.commit();
    transactionStarted = false;
    return review;
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

const columnByField = {
  productRowId: "product_row_id",
  customerName: "customer_name",
  customerEmail: "customer_email",
  customerPhone: "customer_phone",
  showContactDetails: "show_contact_details",
  location: "location",
  rating: "rating",
  title: "title",
  description: "description",
  imageFilenames: "image_filenames",
  isFeatured: "is_featured",
  status: "status",
  adminReply: "admin_reply",
};

function serializeField(field, value) {
  if (field === "imageFilenames") return JSON.stringify(value);
  if (field === "isFeatured" || field === "showContactDetails") return value ? 1 : 0;
  return value;
}

export async function updateReview(userId, rowId, fields) {
  const entries = Object.entries(fields);
  if (entries.length) {
    const assignments = entries.map(([field]) => `${columnByField[field]} = ?`);
    const values = entries.map(([field, value]) => serializeField(field, value));
    await database.execute(
      `UPDATE reviews
       SET ${assignments.join(", ")}, updated_by = ?, updated_at = CURRENT_TIMESTAMP(3)
       WHERE id = ? AND user_id = ?`,
      [...values, userId, rowId, userId],
    );
  }
  return findReview(userId, rowId);
}

export async function deactivateReview(userId, rowId) {
  await database.execute(
    `UPDATE reviews
     SET is_active = 0, updated_by = ?, updated_at = CURRENT_TIMESTAMP(3)
     WHERE id = ? AND user_id = ?`,
    [userId, rowId, userId],
  );
  return findReview(userId, rowId);
}
