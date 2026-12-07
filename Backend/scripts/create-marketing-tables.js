import "dotenv/config";
import { readFile } from "node:fs/promises";
import mysql from "mysql2/promise";
import { getDatabaseConfig } from "../src/config/db.js";

const migrationUrl = new URL(
  "../database/migrations/007_create_marketing.sql",
  import.meta.url,
);
const migration = await readFile(migrationUrl, "utf8");
const database = mysql.createPool(getDatabaseConfig());

try {
  for (const statement of migration.split(";").map((part) => part.trim()).filter(Boolean)) {
    await database.query(statement);
  }
  console.log("Marketing banner and video tables are ready.");
} finally {
  await database.end();
}
