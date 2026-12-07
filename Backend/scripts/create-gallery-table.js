import "dotenv/config";
import { readFile } from "node:fs/promises";
import mysql from "mysql2/promise";
import { getDatabaseConfig } from "../src/config/db.js";

const migrationUrl = new URL(
  "../database/migrations/003_create_gallery.sql",
  import.meta.url,
);
const migration = await readFile(migrationUrl, "utf8");
const database = mysql.createPool(getDatabaseConfig());

try {
  await database.query(migration);
  const [columns] = await database.query("SHOW COLUMNS FROM gallery");
  const expectedColumns = [
    "id",
    "gallery_id",
    "user_id",
    "image_filename",
    "title",
    "category",
    "featured",
    "span",
    "status",
    "created_by",
    "created_at",
    "updated_by",
    "updated_at",
  ];
  const actualColumns = columns.map(({ Field }) => Field);
  if (actualColumns.join(",") !== expectedColumns.join(",")) {
    throw new Error(`Unexpected gallery table columns: ${actualColumns.join(", ")}`);
  }

  const [indexes] = await database.query("SHOW INDEX FROM gallery");
  if (
    !indexes.some(
      (index) => index.Key_name === "uq_gallery_gallery_id" && index.Non_unique === 0,
    )
  ) {
    throw new Error("gallery.gallery_id must have a unique database constraint.");
  }

  console.log(`gallery table is ready: ${actualColumns.join(", ")}`);
} finally {
  await database.end();
}
