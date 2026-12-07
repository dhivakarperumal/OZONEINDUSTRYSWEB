import "dotenv/config";
import { readFile } from "node:fs/promises";
import mysql from "mysql2/promise";
import { getDatabaseConfig } from "../src/config/db.js";

const migrationUrls = [
  new URL("../database/migrations/010_create_business_documents.sql", import.meta.url),
  new URL("../database/migrations/011_create_saved_quotations.sql", import.meta.url),
];
const database = mysql.createPool(getDatabaseConfig());

try {
  for (const migrationUrl of migrationUrls) {
    const migration = await readFile(migrationUrl, "utf8");
    for (const statement of migration.split(";").map((part) => part.trim()).filter(Boolean)) {
      await database.query(statement);
    }
  }
  console.log("Business document and saved quotation tables are ready.");
} finally {
  await database.end();
}
