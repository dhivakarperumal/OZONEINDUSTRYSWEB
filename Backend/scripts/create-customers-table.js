import "dotenv/config";
import { readFile } from "node:fs/promises";
import mysql from "mysql2/promise";
import { getDatabaseConfig } from "../src/config/db.js";

const migrationUrl = new URL(
  "../database/migrations/009_create_customers.sql",
  import.meta.url,
);
const migration = await readFile(migrationUrl, "utf8");
const customerFieldsMigration = await readFile(
  new URL("../database/migrations/013_add_customer_quotation_fields.sql", import.meta.url),
  "utf8",
);
const database = mysql.createPool(getDatabaseConfig());

try {
  await database.query(migration);
  for (const statement of customerFieldsMigration
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)) {
    const columnName = statement.match(/^ALTER TABLE customers\s+ADD COLUMN (\w+)/i)?.[1];
    if (!columnName) throw new Error("Customer migration statement is invalid.");

    const [columns] = await database.query(
      "SHOW COLUMNS FROM customers LIKE ?",
      [columnName],
    );
    if (columns.length === 0) await database.query(statement);
  }
  console.log("Customer table is ready.");
} finally {
  await database.end();
}
