import { database } from "../config/database.js";

export async function createContactInquiry(fields) {
  const [result] = await database.execute(
    `INSERT INTO contact_inquiries (name, email, phone, subject, message)
     VALUES (?, ?, ?, ?, ?)`,
    [fields.name, fields.email, fields.phone, fields.subject, fields.message],
  );
  return result.insertId;
}

export async function listContactInquiries() {
  const [rows] = await database.execute(
    `SELECT id, name, email, phone, subject, message, status, created_at AS createdAt
     FROM contact_inquiries
     ORDER BY created_at DESC, id DESC`,
  );
  return rows;
}
