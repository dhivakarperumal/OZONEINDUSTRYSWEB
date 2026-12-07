import "dotenv/config";
import { readFile } from "node:fs/promises";
import mysql from "mysql2/promise";
import { getDatabaseConfig } from "../src/config/db.js";

const migrationUrl = new URL(
  "../database/migrations/002_create_services.sql",
  import.meta.url,
);
const migration = await readFile(migrationUrl, "utf8");
const database = mysql.createPool(getDatabaseConfig());

try {
  await database.query(migration);
  const [columns] = await database.query("SHOW COLUMNS FROM services");
  const expectedColumns = [
    "id",
    "service_id",
    "user_id",
    "title",
    "icon",
    "description",
    "items",
    "status",
    "created_by",
    "created_at",
    "updated_by",
    "updated_at",
  ];
  const actualColumns = columns.map(({ Field }) => Field);
  if (actualColumns.join(",") !== expectedColumns.join(",")) {
    throw new Error(`Unexpected services table columns: ${actualColumns.join(", ")}`);
  }

  const [indexes] = await database.query("SHOW INDEX FROM services");
  if (
    !indexes.some(
      (index) => index.Key_name === "uq_services_service_id" && index.Non_unique === 0,
    )
  ) {
    throw new Error("services.service_id must have a unique database constraint.");
  }

  console.log(`services table is ready: ${columns.map(({ Field }) => Field).join(", ")}`);
} finally {
  await database.end();
}
