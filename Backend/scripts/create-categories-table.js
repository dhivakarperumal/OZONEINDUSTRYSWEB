import "dotenv/config";
import { readFile } from "node:fs/promises";
import mysql from "mysql2/promise";
import { getDatabaseConfig } from "../src/config/db.js";

const migrationUrl = new URL(
  "../database/migrations/005_create_categories.sql",
  import.meta.url,
);
const migration = await readFile(migrationUrl, "utf8");
const database = mysql.createPool(getDatabaseConfig());

try {
  await database.query(migration);
  const [columns] = await database.query("SHOW COLUMNS FROM categories");
  const expectedColumns = [
    "id",
    "category_id",
    "user_id",
    "slug",
    "name",
    "description",
    "image_filename",
    "icon",
    "parent_id",
    "is_active",
    "created_by",
    "created_at",
    "updated_by",
    "updated_at",
  ];
  const actualColumns = columns.map(({ Field }) => Field);
  if (actualColumns.join(",") !== expectedColumns.join(",")) {
    throw new Error(`Unexpected categories table columns: ${actualColumns.join(", ")}`);
  }

  const [indexes] = await database.query("SHOW INDEX FROM categories");
  for (const indexName of ["uq_categories_category_id", "uq_categories_user_slug"]) {
    if (!indexes.some((index) => index.Key_name === indexName && index.Non_unique === 0)) {
      throw new Error(`categories table requires a unique ${indexName} index.`);
    }
  }

  console.log(`categories table is ready: ${actualColumns.join(", ")}`);
} finally {
  await database.end();
}
