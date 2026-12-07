import "dotenv/config";
import { readFile } from "node:fs/promises";
import mysql from "mysql2/promise";
import { getDatabaseConfig } from "../src/config/db.js";

const migrationUrl = new URL(
  "../database/migrations/006_create_reviews.sql",
  import.meta.url,
);
const migration = await readFile(migrationUrl, "utf8");
const database = mysql.createPool(getDatabaseConfig());

try {
  await database.query(migration);
  const [columns] = await database.query("SHOW COLUMNS FROM reviews");
  const expectedColumns = [
    "id",
    "review_id",
    "user_id",
    "product_row_id",
    "customer_name",
    "customer_email",
    "customer_phone",
    "location",
    "rating",
    "title",
    "description",
    "image_filenames",
    "is_verified_purchase",
    "is_featured",
    "status",
    "admin_reply",
    "is_active",
    "created_by",
    "created_at",
    "updated_by",
    "updated_at",
  ];
  const actualColumns = columns.map(({ Field }) => Field);
  if (actualColumns.join(",") !== expectedColumns.join(",")) {
    throw new Error(`Unexpected reviews table columns: ${actualColumns.join(", ")}`);
  }

  const [indexes] = await database.query("SHOW INDEX FROM reviews");
  if (!indexes.some((index) => index.Key_name === "uq_reviews_review_id" && index.Non_unique === 0)) {
    throw new Error("reviews table requires a unique uq_reviews_review_id index.");
  }

  console.log(`reviews table is ready: ${actualColumns.join(", ")}`);
} finally {
  await database.end();
}
