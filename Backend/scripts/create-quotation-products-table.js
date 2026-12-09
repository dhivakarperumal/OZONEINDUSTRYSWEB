import "dotenv/config";
import { readFile } from "node:fs/promises";
import mysql from "mysql2/promise";
import { getDatabaseConfig } from "../src/config/db.js";

const migrationUrl = new URL(
  "../database/migrations/018_create_quotationproducts.sql",
  import.meta.url,
);
const migration = await readFile(migrationUrl, "utf8");
const database = mysql.createPool(getDatabaseConfig());

try {
  await database.query(migration);
  const [columns] = await database.query("SHOW COLUMNS FROM quotationproducts");
  const expectedColumns = [
    "id",
    "product_id",
    "product_name",
    "square_fit_price",
    "created_at",
    "updated_at",
  ];
  const actualColumns = columns.map(({ Field }) => Field);
  if (actualColumns.join(",") !== expectedColumns.join(",")) {
    throw new Error(
      `Unexpected quotationproducts table columns: ${actualColumns.join(", ")}`,
    );
  }

  const [indexes] = await database.query("SHOW INDEX FROM quotationproducts");
  if (
    !indexes.some(
      (index) =>
        index.Key_name === "uq_quotationproducts_product_id" &&
        index.Non_unique === 0,
    )
  ) {
    throw new Error("quotationproducts requires a unique product_id index.");
  }

  console.log(`quotationproducts table is ready: ${actualColumns.join(", ")}`);
} finally {
  await database.end();
}
