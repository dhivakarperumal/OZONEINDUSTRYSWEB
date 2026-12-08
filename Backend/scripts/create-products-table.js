import "dotenv/config";
import { readFile } from "node:fs/promises";
import mysql from "mysql2/promise";
import { getDatabaseConfig } from "../src/config/db.js";

const migrationUrl = new URL(
  "../database/migrations/004_create_products.sql",
  import.meta.url,
);
const migration = await readFile(migrationUrl, "utf8");
const productTagsMigrationUrl = new URL(
  "../database/migrations/015_add_product_tags.sql",
  import.meta.url,
);
const productTagsMigration = await readFile(productTagsMigrationUrl, "utf8");
const database = mysql.createPool(getDatabaseConfig());

try {
  await database.query(migration);
  let [columns] = await database.query("SHOW COLUMNS FROM products");
  if (!columns.some(({ Field }) => Field === "tags")) {
    const statements = productTagsMigration
      .split(";")
      .map((part) => part.trim())
      .filter(Boolean);
    for (const statement of statements) {
      await database.query(statement);
    }
    [columns] = await database.query("SHOW COLUMNS FROM products");
  }

  const expectedColumns = [
    "id",
    "product_id",
    "user_id",
    "slug",
    "name",
    "category",
    "short_description",
    "description",
    "features",
    "specification",
    "applications",
    "advantages",
    "tags",
    "available_colors",
    "sizes",
    "warranty",
    "cover_image_filename",
    "gallery_images",
    "additional_images",
    "badge",
    "badge_color",
    "is_active",
    "created_by",
    "created_at",
    "updated_by",
    "updated_at",
  ];
  const actualColumns = columns.map(({ Field }) => Field);
  if (actualColumns.join(",") !== expectedColumns.join(",")) {
    throw new Error(`Unexpected products table columns: ${actualColumns.join(", ")}`);
  }

  const [indexes] = await database.query("SHOW INDEX FROM products");
  for (const indexName of ["uq_products_product_id", "uq_products_user_slug"]) {
    if (!indexes.some((index) => index.Key_name === indexName && index.Non_unique === 0)) {
      throw new Error(`products table requires a unique ${indexName} index.`);
    }
  }

  console.log(`products table is ready: ${actualColumns.join(", ")}`);
} finally {
  await database.end();
}
