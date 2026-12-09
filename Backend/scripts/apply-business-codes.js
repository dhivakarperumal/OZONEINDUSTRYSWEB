import "dotenv/config";
import { readFile } from "node:fs/promises";
import mysql from "mysql2/promise";
import { getDatabaseConfig } from "../src/config/db.js";
import {
  allocateBusinessCode,
  getCodeSettingsForUser,
} from "../src/modules/businessCodeModule.js";

const migrationUrls = [
  new URL("../database/migrations/021_create_code_settings.sql", import.meta.url),
  new URL("../database/migrations/022_create_business_code_sequences.sql", import.meta.url),
];
const codeTypes = [
  { key: "product", tables: ["products"] },
  { key: "quotation", tables: ["quotation_pdf_preview", "saved_quotations"] },
  { key: "customer", tables: ["customers"] },
  { key: "category", tables: ["categories"] },
  { key: "service", tables: ["services"] },
  { key: "gallery", tables: ["gallery"] },
  { key: "marketing", tables: ["marketing_banners", "marketing_videos"] },
];
const database = mysql.createPool(getDatabaseConfig());

try {
  for (const migrationUrl of migrationUrls) {
    const migration = await readFile(migrationUrl, "utf8");
    for (const statement of migration.split(";").map((part) => part.trim()).filter(Boolean)) {
      await database.query(statement);
    }
  }

  const tables = [...new Set(codeTypes.flatMap(({ tables: typeTables }) => typeTables))];
  for (const table of tables) {
    const [[column]] = await database.query(
      "SHOW COLUMNS FROM ?? LIKE 'business_code'",
      [table],
    );
    if (!column) {
      await database.query(
        "ALTER TABLE ?? ADD COLUMN business_code VARCHAR(64) NULL AFTER id",
        [table],
      );
    }

    const indexName = `uq_${table}_user_business_code`;
    const [indexes] = await database.query(
      "SHOW INDEX FROM ?? WHERE Key_name = ?",
      [table, indexName],
    );
    if (indexes.length === 0) {
      await database.query(
        "ALTER TABLE ?? ADD UNIQUE INDEX ?? (user_id, business_code)",
        [table, indexName],
      );
    }
  }

  for (const { key: codeType, tables: typeTables } of codeTypes) {
    const userIds = new Set();
    for (const table of typeTables) {
      const [rows] = await database.query(
        "SELECT DISTINCT user_id FROM ?? WHERE business_code IS NULL",
        [table],
      );
      for (const row of rows) userIds.add(row.user_id);
    }

    for (const userId of userIds) {
      const unions = typeTables.map(
        (table) =>
          "SELECT id, created_at AS createdAt, ? AS tableName FROM ?? WHERE user_id = ? AND business_code IS NULL",
      );
      const values = typeTables.flatMap((table) => [table, table, userId]);
      const [rows] = await database.query(
        `${unions.join(" UNION ALL ")} ORDER BY createdAt, id, tableName`,
        values,
      );
      if (rows.length === 0) continue;

      const connection = await database.getConnection();
      try {
        await connection.beginTransaction();
        const settings = await getCodeSettingsForUser(connection, userId);
        for (const row of rows) {
          const businessCode = await allocateBusinessCode(
            connection,
            userId,
            codeType,
            settings,
          );
          const [result] = await connection.query(
            "UPDATE ?? SET business_code = ? WHERE id = ? AND user_id = ? AND business_code IS NULL",
            [row.tableName, businessCode, row.id, userId],
          );
          if (result.affectedRows !== 1) {
            throw new Error(
              `Failed to backfill ${codeType} business code for record ${row.id}.`,
            );
          }
        }
        await connection.commit();
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
    }
  }

  console.log("Business code columns are ready and existing records are backfilled.");
} finally {
  await database.end();
}
