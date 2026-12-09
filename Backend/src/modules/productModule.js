import { database } from "../config/database.js";
import { getExclusiveEndDate } from "./dateRange.js";
import { allocateBusinessCode } from "./businessCodeModule.js";

const productFields = `
  id,
  product_id AS productId,
  business_code AS businessCode,
  user_id AS userId,
  slug,
  name,
  category,
  short_description AS shortDescription,
  description,
  features,
  specification,
  applications,
  advantages,
  tags,
  available_colors AS availableColors,
  sizes,
  warranty,
  cover_image_filename AS coverImageFilename,
  gallery_images AS galleryImageFilenames,
  additional_images AS additionalImageFilenames,
  badge,
  badge_color AS badgeColor,
  is_active AS isActiveValue,
  IF(is_active = 1, 'Active', 'Inactive') AS status,
  created_by AS createdBy,
  created_at AS createdAt,
  updated_by AS updatedBy,
  updated_at AS updatedAt
`;

const publicProductFields = `
  id,
  product_id AS productId,
  business_code AS businessCode,
  slug,
  name,
  category,
  short_description AS shortDescription,
  description,
  features,
  specification,
  applications,
  advantages,
  tags,
  available_colors AS availableColors,
  sizes,
  warranty,
  cover_image_filename AS coverImageFilename,
  gallery_images AS galleryImageFilenames,
  additional_images AS additionalImageFilenames,
  badge,
  badge_color AS badgeColor,
  1 AS isActiveValue,
  'Active' AS status
`;

function parseJson(value, fallback) {
  if (typeof value !== "string") return value ?? fallback;
  const parsed = JSON.parse(value);
  return parsed ?? fallback;
}

function imageUrl(filename) {
  return `/uploads/products/${filename}`;
}

function normalizeProduct(row) {
  if (!row) return null;
  const gallery = parseJson(row.galleryImageFilenames, []).map(imageUrl);
  const additionalImages = parseJson(row.additionalImageFilenames, []).map(imageUrl);
  const coverImage = imageUrl(row.coverImageFilename);

  return {
    ...row,
    isActive: Boolean(row.isActiveValue),
    coverImage,
    gallery,
    additionalImages,
    image: [coverImage, ...gallery],
    features: parseJson(row.features, []),
    specification: parseJson(row.specification, {}),
    applications: parseJson(row.applications, []),
    advantages: parseJson(row.advantages, []),
    tags: parseJson(row.tags, []),
    availableColors: parseJson(row.availableColors, []),
  };
}

async function findProduct(userId, rowId, connection = database) {
  const [rows] = await connection.execute(
    `SELECT ${productFields} FROM products WHERE id = ? AND user_id = ? LIMIT 1`,
    [rowId, userId],
  );
  return normalizeProduct(rows[0]);
}

export async function listProducts(
  userId,
  { search, category, status, badge, dateRange = null },
) {
  const conditions = ["user_id = ?"];
  const values = [userId];

  if (dateRange) {
    conditions.push(
      "created_at >= CONVERT_TZ(?, '+05:30', @@session.time_zone)",
      "created_at < CONVERT_TZ(?, '+05:30', @@session.time_zone)",
    );
    values.push(
      `${dateRange.startDate} 00:00:00`,
      `${getExclusiveEndDate(dateRange.endDate)} 00:00:00`,
    );
  }
  if (category !== "All") {
    conditions.push("category = ?");
    values.push(category);
  }
  if (status !== "All") {
    conditions.push("is_active = ?");
    values.push(status === "Active" ? 1 : 0);
  }
  if (badge !== "All") {
    conditions.push("badge = ?");
    values.push(badge);
  }
  if (search) {
    conditions.push("name LIKE ?");
    values.push(`%${search}%`);
  }

  const [rows] = await database.execute(
    `SELECT ${productFields} FROM products WHERE ${conditions.join(" AND ")} ORDER BY id DESC`,
    values,
  );
  const [categoryRows] = await database.execute(
    "SELECT DISTINCT category FROM products WHERE user_id = ? ORDER BY category",
    [userId],
  );

  return {
    products: rows.map(normalizeProduct),
    categories: categoryRows.map((row) => row.category),
  };
}

export async function listPublicProducts() {
  const [rows] = await database.execute(
    `SELECT ${publicProductFields}
     FROM products
     WHERE is_active = 1 AND product_id IS NOT NULL
     ORDER BY id DESC`,
  );
  const [categoryRows] = await database.execute(
    "SELECT DISTINCT category FROM products WHERE is_active = 1 AND product_id IS NOT NULL ORDER BY category",
  );

  return {
    products: rows.map(normalizeProduct),
    categories: categoryRows.map((row) => row.category),
  };
}

export async function getProduct(userId, rowId) {
  return findProduct(userId, rowId);
}

function serializeField(field, value) {
  if (
    ["features", "specification", "applications", "advantages", "tags", "availableColors",
      "galleryImageFilenames", "additionalImageFilenames"].includes(field)
  ) {
    return JSON.stringify(value);
  }
  if (field === "isActive") return value ? 1 : 0;
  return value;
}

export async function createProduct(userId, fields) {
  const connection = await database.getConnection();
  let transactionStarted = false;
  try {
    await connection.beginTransaction();
    transactionStarted = true;
    const [result] = await connection.execute(
      `INSERT INTO products (
        product_id, user_id, slug, name, category, short_description, description,
        features, specification, applications, advantages, tags, available_colors, sizes,
        warranty, cover_image_filename, gallery_images, additional_images, badge,
        badge_color, is_active, created_by
      ) VALUES (NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        fields.slug,
        fields.name,
        fields.category,
        fields.shortDescription,
        fields.description,
        JSON.stringify(fields.features),
        JSON.stringify(fields.specification),
        JSON.stringify(fields.applications),
        JSON.stringify(fields.advantages),
        JSON.stringify(fields.tags),
        JSON.stringify(fields.availableColors),
        fields.sizes,
        fields.warranty,
        fields.coverImageFilename,
        JSON.stringify(fields.galleryImageFilenames),
        JSON.stringify(fields.additionalImageFilenames),
        fields.badge || null,
        fields.badgeColor,
        fields.isActive ? 1 : 0,
        userId,
      ],
    );

    const id = result.insertId;
    const productId = `PROD${String(id).padStart(5, "0")}`;
    const businessCode = await allocateBusinessCode(
      connection,
      userId,
      "product",
    );
    await connection.execute(
      "UPDATE products SET product_id = ?, business_code = ? WHERE id = ? AND user_id = ?",
      [productId, businessCode, id, userId],
    );

    const product = await findProduct(userId, id, connection);
    if (!product) throw new Error("Created product could not be loaded.");
    await connection.commit();
    transactionStarted = false;
    return product;
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

const columnByField = {
  slug: "slug",
  name: "name",
  category: "category",
  shortDescription: "short_description",
  description: "description",
  features: "features",
  specification: "specification",
  applications: "applications",
  advantages: "advantages",
  tags: "tags",
  availableColors: "available_colors",
  sizes: "sizes",
  warranty: "warranty",
  coverImageFilename: "cover_image_filename",
  galleryImageFilenames: "gallery_images",
  additionalImageFilenames: "additional_images",
  badge: "badge",
  badgeColor: "badge_color",
  isActive: "is_active",
};

export async function updateProduct(userId, rowId, fields) {
  const entries = Object.entries(fields);
  const assignments = entries.map(([field]) => `${columnByField[field]} = ?`);
  const values = entries.map(([field, value]) => serializeField(field, value));

  await database.execute(
    `UPDATE products
     SET ${assignments.join(", ")}, updated_by = ?, updated_at = CURRENT_TIMESTAMP(3)
     WHERE id = ? AND user_id = ?`,
    [...values, userId, rowId, userId],
  );
  return findProduct(userId, rowId);
}

export async function deleteProduct(userId, rowId) {
  const connection = await database.getConnection();
  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;
    const [rows] = await connection.execute(
      `SELECT ${productFields}
       FROM products
       WHERE id = ? AND user_id = ?
       FOR UPDATE`,
      [rowId, userId],
    );
    const product = normalizeProduct(rows[0]);
    if (!product) {
      await connection.rollback();
      transactionStarted = false;
      return null;
    }

    const [result] = await connection.execute(
      "DELETE FROM products WHERE id = ? AND user_id = ?",
      [rowId, userId],
    );
    if (result.affectedRows !== 1) {
      throw new Error("The product could not be deleted.");
    }

    await connection.commit();
    transactionStarted = false;
    return product;
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
