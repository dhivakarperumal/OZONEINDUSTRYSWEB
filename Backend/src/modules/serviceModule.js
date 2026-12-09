import { database } from "../config/database.js";
import { allocateBusinessCode } from "./businessCodeModule.js";

const serviceFields = `
  id,
  service_id AS serviceId,
  business_code AS businessCode,
  title,
  icon,
  description,
  items,
  status,
  created_by AS createdBy,
  created_at AS createdAt,
  updated_by AS updatedBy,
  updated_at AS updatedAt
`;

function normalizeService(row) {
  if (!row) return null;
  const items = typeof row.items === "string" ? JSON.parse(row.items) : row.items;
  if (!Array.isArray(items)) {
    throw new Error("Stored service items are not a valid array.");
  }
  return { ...row, items };
}

async function findService(userId, serviceRowId, connection = database) {
  const [rows] = await connection.execute(
    `SELECT ${serviceFields} FROM services WHERE id = ? AND user_id = ? LIMIT 1`,
    [serviceRowId, userId],
  );
  return normalizeService(rows[0]);
}

export async function listServices(userId, { search, status }) {
  const conditions = ["user_id = ?"];
  const values = [userId];

  if (status !== "All") {
    conditions.push("status = ?");
    values.push(status);
  }
  if (search) {
    conditions.push(
      "(service_id LIKE ? OR title LIKE ? OR description LIKE ? OR CAST(items AS CHAR) LIKE ?)",
    );
    const query = `%${search}%`;
    values.push(query, query, query, query);
  }

  const [rows] = await database.execute(
    `SELECT ${serviceFields} FROM services WHERE ${conditions.join(" AND ")} ORDER BY id DESC`,
    values,
  );
  return rows.map(normalizeService);
}

export async function listPublicServices() {
  const [rows] = await database.execute(
    `SELECT s.id, s.business_code AS businessCode,
            s.title, s.icon, s.description, s.items
     FROM services s
     INNER JOIN users u ON u.user_id = s.user_id
     WHERE s.status = 'Active' AND u.status = 'Active' AND LOWER(u.role) = 'admin'
     ORDER BY s.id DESC`,
  );
  return rows.map(normalizeService);
}

export async function getService(userId, serviceRowId) {
  return findService(userId, serviceRowId);
}

export async function createService(userId, fields) {
  const connection = await database.getConnection();
  let transactionStarted = false;
  try {
    await connection.beginTransaction();
    transactionStarted = true;
    const [result] = await connection.execute(
      `INSERT INTO services
        (service_id, user_id, title, icon, description, items, status, created_by)
       VALUES (NULL, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        fields.title,
        fields.icon,
        fields.description,
        JSON.stringify(fields.items),
        fields.status,
        userId,
      ],
    );

    const id = result.insertId;
    const serviceId = `SERV${String(id).padStart(5, "0")}`;
    const businessCode = await allocateBusinessCode(
      connection,
      userId,
      "service",
    );
    await connection.execute(
      "UPDATE services SET service_id = ?, business_code = ? WHERE id = ? AND user_id = ?",
      [serviceId, businessCode, id, userId],
    );

    const service = await findService(userId, id, connection);
    if (!service) throw new Error("Created service could not be loaded.");
    await connection.commit();
    transactionStarted = false;
    return service;
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function updateService(userId, serviceRowId, fields) {
  const columnByField = {
    title: "title",
    icon: "icon",
    description: "description",
    items: "items",
    status: "status",
  };
  const entries = Object.entries(fields);
  const assignments = entries.map(([field]) => `${columnByField[field]} = ?`);
  const values = entries.map(([field, value]) =>
    field === "items" ? JSON.stringify(value) : value,
  );

  await database.execute(
    `UPDATE services
     SET ${assignments.join(", ")}, updated_by = ?, updated_at = CURRENT_TIMESTAMP(3)
     WHERE id = ? AND user_id = ?`,
    [...values, userId, serviceRowId, userId],
  );
  return findService(userId, serviceRowId);
}

export async function deleteService(userId, serviceRowId) {
  const [result] = await database.execute(
    "DELETE FROM services WHERE id = ? AND user_id = ?",
    [serviceRowId, userId],
  );
  return result.affectedRows > 0;
}
