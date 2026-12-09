import { database } from "../config/database.js";
import { allocateBusinessCode } from "./businessCodeModule.js";

const galleryFields = `
  id,
  gallery_id AS galleryId,
  business_code AS businessCode,
  CONCAT('/uploads/gallery/', image_filename) AS image,
  title,
  category,
  featured,
  span,
  status,
  created_by AS createdBy,
  created_at AS createdAt,
  updated_by AS updatedBy,
  updated_at AS updatedAt
`;

function normalizeGallery(row) {
  return row ? { ...row, featured: Boolean(row.featured) } : null;
}

async function findGallery(userId, rowId, connection = database) {
  const [rows] = await connection.execute(
    `SELECT ${galleryFields} FROM gallery WHERE id = ? AND user_id = ? LIMIT 1`,
    [rowId, userId],
  );
  return normalizeGallery(rows[0]);
}

export async function listGallery(userId, { search, category, featured, status }) {
  const conditions = ["user_id = ?"];
  const values = [userId];

  if (category !== "All") {
    conditions.push("category = ?");
    values.push(category);
  }
  if (featured !== "All") {
    conditions.push("featured = ?");
    values.push(featured === "Yes" ? 1 : 0);
  }
  if (status !== "All") {
    conditions.push("status = ?");
    values.push(status);
  }
  if (search) {
    conditions.push("title LIKE ?");
    values.push(`%${search}%`);
  }

  const [rows] = await database.execute(
    `SELECT ${galleryFields} FROM gallery WHERE ${conditions.join(" AND ")} ORDER BY id DESC`,
    values,
  );
  return rows.map(normalizeGallery);
}

export async function listPublicGallery({ search, category, featured }) {
  const conditions = [
    "g.status = 'Active'",
    "u.status = 'Active'",
    "LOWER(u.role) = 'admin'",
  ];
  const values = [];

  if (category !== "All") {
    conditions.push("g.category = ?");
    values.push(category);
  }
  if (featured !== "All") {
    conditions.push("g.featured = ?");
    values.push(featured === "Yes" ? 1 : 0);
  }
  if (search) {
    conditions.push("g.title LIKE ?");
    values.push(`%${search}%`);
  }

  const [rows] = await database.execute(
    `SELECT
       g.id,
       g.gallery_id AS galleryId,
       g.business_code AS businessCode,
       CONCAT('/uploads/gallery/', g.image_filename) AS image,
       g.title,
       g.category,
       g.featured,
       g.span,
       g.status
     FROM gallery g
     INNER JOIN users u ON u.user_id = g.user_id
     WHERE ${conditions.join(" AND ")}
     ORDER BY g.id DESC`,
    values,
  );
  return rows.map(normalizeGallery);
}

export async function getGallery(userId, rowId) {
  return findGallery(userId, rowId);
}

export async function createGallery(userId, fields) {
  const connection = await database.getConnection();
  let transactionStarted = false;
  try {
    await connection.beginTransaction();
    transactionStarted = true;
    const [result] = await connection.execute(
      `INSERT INTO gallery
        (gallery_id, user_id, image_filename, title, category, featured, span, status, created_by)
       VALUES (NULL, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        fields.imageFilename,
        fields.title,
        fields.category,
        fields.featured ? 1 : 0,
        fields.span,
        fields.status,
        userId,
      ],
    );

    const id = result.insertId;
    const galleryId = `GALL${String(id).padStart(5, "0")}`;
    const businessCode = await allocateBusinessCode(
      connection,
      userId,
      "gallery",
    );
    await connection.execute(
      "UPDATE gallery SET gallery_id = ?, business_code = ? WHERE id = ? AND user_id = ?",
      [galleryId, businessCode, id, userId],
    );

    const gallery = await findGallery(userId, id, connection);
    if (!gallery) throw new Error("Created gallery image could not be loaded.");
    await connection.commit();
    transactionStarted = false;
    return gallery;
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function updateGallery(userId, rowId, fields) {
  const columnByField = {
    imageFilename: "image_filename",
    title: "title",
    category: "category",
    featured: "featured",
    span: "span",
    status: "status",
  };
  const entries = Object.entries(fields);
  const assignments = entries.map(([field]) => `${columnByField[field]} = ?`);
  const values = entries.map(([field, value]) =>
    field === "featured" ? (value ? 1 : 0) : value,
  );

  await database.execute(
    `UPDATE gallery
     SET ${assignments.join(", ")}, updated_by = ?, updated_at = CURRENT_TIMESTAMP(3)
     WHERE id = ? AND user_id = ?`,
    [...values, userId, rowId, userId],
  );
  return findGallery(userId, rowId);
}

export async function deleteGallery(userId, rowId) {
  const connection = await database.getConnection();
  let transactionStarted = false;
  try {
    await connection.beginTransaction();
    transactionStarted = true;

    const [rows] = await connection.execute(
      `SELECT ${galleryFields} FROM gallery
       WHERE id = ? AND user_id = ? LIMIT 1 FOR UPDATE`,
      [rowId, userId],
    );
    const gallery = normalizeGallery(rows[0]);
    if (!gallery) {
      await connection.commit();
      transactionStarted = false;
      return null;
    }

    const [result] = await connection.execute(
      "DELETE FROM gallery WHERE id = ? AND user_id = ?",
      [rowId, userId],
    );
    if (!result.affectedRows) {
      await connection.rollback();
      transactionStarted = false;
      return null;
    }

    await connection.commit();
    transactionStarted = false;
    return gallery;
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
