import "dotenv/config";
import { readFile } from "node:fs/promises";
import mysql from "mysql2/promise";
import { getDatabaseConfig } from "../src/config/db.js";

const migrationUrl = new URL(
  "../database/migrations/001_create_users.sql",
  import.meta.url,
);
const migration = await readFile(migrationUrl, "utf8");
const expectedColumns = [
  "id",
  "user_id",
  "username",
  "name",
  "email",
  "phone",
  "password_hash",
  "role",
  "status",
  "created_at",
  "updated_at",
  "address",
  "profile_image",
];
const database = mysql.createPool(getDatabaseConfig());

try {
  await database.query(migration);
  const [columns] = await database.query("SHOW COLUMNS FROM users");
  const actualColumns = columns.map(({ Field }) => Field);

  if (actualColumns.join(",") !== expectedColumns.join(",")) {
    throw new Error(
      `Unexpected users table columns: ${actualColumns.join(", ")}`,
    );
  }

  const userIdColumn = columns.find(({ Field }) => Field === "user_id");
  if (userIdColumn.Type.toLowerCase() !== "char(36)" || userIdColumn.Extra) {
    throw new Error("users.user_id must be a non-auto-incrementing CHAR(36) UUID.");
  }
  const numericIdColumn = columns.find(({ Field }) => Field === "id");
  if (
    !numericIdColumn.Type.toLowerCase().startsWith("int(") ||
    !numericIdColumn.Type.toLowerCase().includes("unsigned") ||
    numericIdColumn.Extra !== "auto_increment"
  ) {
    throw new Error("users.id must be an auto-incrementing unsigned integer.");
  }

  let [indexes] = await database.query("SHOW INDEX FROM users");
  let indexNames = new Set(indexes.map(({ Key_name }) => Key_name));

  if (!indexNames.has("uq_users_auto_increment")) {
    await database.query(
      "ALTER TABLE users ADD UNIQUE KEY uq_users_auto_increment (id)",
    );
  }

  if (!indexNames.has("uq_users_username")) {
    const [[duplicates]] = await database.query(
      "SELECT COUNT(*) AS count FROM (SELECT username FROM users GROUP BY username HAVING COUNT(*) > 1) AS duplicate_usernames",
    );
    if (duplicates.count > 0) {
      throw new Error("Cannot add a unique username index: duplicate usernames exist.");
    }
    await database.query(
      "ALTER TABLE users ADD UNIQUE KEY uq_users_username (username)",
    );
  }

  if (!indexNames.has("uq_users_email")) {
    const [[duplicates]] = await database.query(
      "SELECT COUNT(*) AS count FROM (SELECT email FROM users WHERE email IS NOT NULL GROUP BY email HAVING COUNT(*) > 1) AS duplicate_emails",
    );
    if (duplicates.count > 0) {
      throw new Error("Cannot add a unique email index: duplicate email addresses exist.");
    }
    await database.query(
      "ALTER TABLE users ADD UNIQUE KEY uq_users_email (email)",
    );
  }

  indexes = await database.query("SHOW INDEX FROM users");
  indexNames = new Set(indexes[0].map(({ Key_name }) => Key_name));
  if (indexNames.has("idx_users_email")) {
    await database.query("ALTER TABLE users DROP INDEX idx_users_email");
  }

  console.log(`users table is ready: ${actualColumns.join(", ")}`);
} finally {
  await database.end();
}
