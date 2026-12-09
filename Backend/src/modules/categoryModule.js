import { database } from "../config/database.js";
import { allocateBusinessCode } from "./businessCodeModule.js";

const categoryFields = `
  id,
  category_id AS categoryId,
  business_code AS businessCode,
  slug,
  name,
  description,
  image_filename AS imageFilename,
  icon,
  parent_id AS parentId,
  IF(is_active = 1, 'Active', 'Inactive') AS status,
  is_active AS isActiveValue,
  created_by AS createdBy,
  created_at AS createdAt,
  updated_by AS updatedBy,
  updated_at AS updatedAt
`;

function normalizeCategory(row) {
  if (!row) return null;
  const parentId = row.parentId === null ? null : Number(row.parentId);
  return {
    ...row,
    parentId,
    isActive: Boolean(row.isActiveValue),
    image: row.imageFilename ? `/uploads/categories/${row.imageFilename}` : null,
  };
}

function addCategoryPaths(categories) {
  const byId = new Map(categories.map((category) => [category.id, category]));
  return categories.map((category) => {
    const names = [];
    const visited = new Set();
    let current = category;

    while (current && !visited.has(current.id)) {
      visited.add(current.id);
      names.push(current.name);
      current = current.parentId === null ? null : byId.get(current.parentId);
    }

    const parent = category.parentId === null ? null : byId.get(category.parentId);
    return {
      ...category,
      parentName: parent?.name || null,
      path: names.reverse().join(" / "),
      depth: names.length - 1,
    };
  });
}

async function findCategory(userId, categoryRowId, connection = database) {
  const [rows] = await connection.execute(
    `SELECT ${categoryFields} FROM categories WHERE id = ? AND user_id = ? LIMIT 1`,
    [categoryRowId, userId],
  );
  const [category] = addCategoryPaths(rows.map(normalizeCategory));
  return category || null;
}

export async function listCategories(userId, { search, status, parentId }) {
  const [rows] = await database.execute(
    `SELECT ${categoryFields} FROM categories WHERE user_id = ? ORDER BY id ASC`,
    [userId],
  );
  const allCategories = addCategoryPaths(rows.map(normalizeCategory));
  const query = search.toLocaleLowerCase();
  const categories = allCategories
    .filter((category) => {
      if (status !== "All" && category.status !== status) return false;
      if (parentId === "Root" && category.parentId !== null) return false;
      if (typeof parentId === "number" && category.parentId !== parentId) return false;
      if (
        query &&
        !category.name.toLocaleLowerCase().includes(query) &&
        !category.slug.toLocaleLowerCase().includes(query) &&
        !category.categoryId.toLocaleLowerCase().includes(query)
      ) {
        return false;
      }
      return true;
    })
    .sort((left, right) => left.path.localeCompare(right.path));

  return { categories, allCategories };
}

export async function listPublicCategories({ search, parentId }) {
  const [rows] = await database.execute(
    `SELECT
       c.id,
       c.category_id AS categoryId,
       c.business_code AS businessCode,
       c.slug,
       c.name,
       c.description,
       c.image_filename AS imageFilename,
       c.icon,
       c.parent_id AS parentId,
       'Active' AS status,
       1 AS isActiveValue
     FROM categories c
     INNER JOIN users u ON u.user_id = c.user_id
     WHERE c.is_active = 1 AND u.status = 'Active' AND LOWER(u.role) = 'admin'
     ORDER BY c.id ASC`,
  );
  const allCategories = addCategoryPaths(rows.map(normalizeCategory));
  const query = search.toLocaleLowerCase();
  const categories = allCategories
    .filter((category) => {
      if (parentId === "Root" && category.parentId !== null) return false;
      if (typeof parentId === "number" && category.parentId !== parentId) return false;
      if (
        query &&
        !category.name.toLocaleLowerCase().includes(query) &&
        !category.slug.toLocaleLowerCase().includes(query) &&
        !category.categoryId.toLocaleLowerCase().includes(query)
      ) {
        return false;
      }
      return true;
    })
    .sort((left, right) => left.id - right.id);

  return { categories, allCategories };
}

export async function getCategory(userId, categoryRowId) {
  return findCategory(userId, categoryRowId);
}

export async function createCategory(userId, fields) {
  const connection = await database.getConnection();
  let transactionStarted = false;
  try {
    await connection.beginTransaction();
    transactionStarted = true;
    const [result] = await connection.execute(
      `INSERT INTO categories (
        category_id, user_id, slug, name, description, image_filename, icon,
        parent_id, is_active, created_by
      ) VALUES (NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        fields.slug,
        fields.name,
        fields.description,
        fields.imageFilename,
        fields.icon,
        fields.parentId,
        fields.isActive ? 1 : 0,
        userId,
      ],
    );

    const id = result.insertId;
    const categoryId = `CAT${String(id).padStart(5, "0")}`;
    const businessCode = await allocateBusinessCode(
      connection,
      userId,
      "category",
    );
    await connection.execute(
      "UPDATE categories SET category_id = ?, business_code = ? WHERE id = ? AND user_id = ?",
      [categoryId, businessCode, id, userId],
    );

    const category = await findCategory(userId, id, connection);
    if (!category) throw new Error("Created category could not be loaded.");
    await connection.commit();
    transactionStarted = false;
    return category;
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
  description: "description",
  imageFilename: "image_filename",
  icon: "icon",
  parentId: "parent_id",
  isActive: "is_active",
};

export async function updateCategory(userId, categoryRowId, fields) {
  const connection = await database.getConnection();
  let transactionStarted = false;
  const entries = Object.entries(fields);
  const assignments = entries.map(([field]) => `${columnByField[field]} = ?`);
  const values = entries.map(([field, value]) =>
    field === "isActive" ? (value ? 1 : 0) : value,
  );

  try {
    await connection.beginTransaction();
    transactionStarted = true;
    const [rows] = await connection.execute(
      "SELECT id, parent_id AS parentId FROM categories WHERE user_id = ? FOR UPDATE",
      [userId],
    );
    const categories = new Map(
      rows.map((row) => [Number(row.id), {
        id: Number(row.id),
        parentId: row.parentId === null ? null : Number(row.parentId),
      }]),
    );
    if (!categories.has(categoryRowId)) {
      await connection.rollback();
      transactionStarted = false;
      return null;
    }

    let parentId = fields.parentId;
    const visited = new Set();
    while (parentId !== null) {
      if (!categories.has(parentId)) {
        const error = new Error("Parent category was not found for this administrator.");
        error.code = "CATEGORY_PARENT_NOT_FOUND";
        throw error;
      }
      if (parentId === categoryRowId) {
        const error = new Error("A category cannot be moved beneath one of its descendants.");
        error.code = "CATEGORY_PARENT_CYCLE";
        throw error;
      }
      if (visited.has(parentId)) break;
      visited.add(parentId);
      parentId = categories.get(parentId).parentId;
    }

    await connection.execute(
      `UPDATE categories
       SET ${assignments.join(", ")}, updated_by = ?, updated_at = CURRENT_TIMESTAMP(3)
       WHERE id = ? AND user_id = ?`,
      [...values, userId, categoryRowId, userId],
    );
    const category = await findCategory(userId, categoryRowId, connection);
    await connection.commit();
    transactionStarted = false;
    return category;
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function deleteCategory(userId, categoryRowId) {
  const [children] = await database.execute(
    "SELECT id FROM categories WHERE parent_id = ? AND user_id = ? LIMIT 1",
    [categoryRowId, userId],
  );
  if (children.length) return { deleted: false, hasChildren: true };

  const [result] = await database.execute(
    "DELETE FROM categories WHERE id = ? AND user_id = ?",
    [categoryRowId, userId],
  );
  return { deleted: result.affectedRows > 0, hasChildren: false };
}
