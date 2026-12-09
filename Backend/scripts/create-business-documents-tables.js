import "dotenv/config";
import { readFile } from "node:fs/promises";
import mysql from "mysql2/promise";
import { getDatabaseConfig } from "../src/config/db.js";

const migrationUrls = [
  new URL("../database/migrations/010_create_business_documents.sql", import.meta.url),
  new URL("../database/migrations/011_create_saved_quotations.sql", import.meta.url),
];
const sourceMigrationUrl = new URL(
  "../database/migrations/012_add_saved_quotation_source.sql",
  import.meta.url,
);
const quotationStatusMigrationUrl = new URL(
  "../database/migrations/014_add_saved_quotation_status.sql",
  import.meta.url,
);
const cancellationReasonMigrationUrl = new URL(
  "../database/migrations/015_add_saved_quotation_cancellation_reason.sql",
  import.meta.url,
);
const followUpMigrationUrl = new URL(
  "../database/migrations/016_add_saved_quotation_follow_up.sql",
  import.meta.url,
);
const followUpsMigrationUrl = new URL(
  "../database/migrations/017_add_saved_quotation_follow_ups.sql",
  import.meta.url,
);
const quotationImageMigrationUrl = new URL(
  "../database/migrations/019_add_quotation_image.sql",
  import.meta.url,
);
const quotationImagesMigrationUrl = new URL(
  "../database/migrations/020_add_quotation_images.sql",
  import.meta.url,
);
const database = mysql.createPool(getDatabaseConfig());

try {
  const [legacyQuotationTable] = await database.query(
    "SHOW TABLES LIKE 'quotations'",
  );
  const [quotationPdfPreviewTable] = await database.query(
    "SHOW TABLES LIKE 'quotation_pdf_preview'",
  );
  if (legacyQuotationTable.length > 0 && quotationPdfPreviewTable.length > 0) {
    throw new Error(
      "Both quotations and quotation_pdf_preview tables exist; resolve the duplicate tables before migrating.",
    );
  }
  if (legacyQuotationTable.length > 0) {
    await database.query(
      "RENAME TABLE quotations TO quotation_pdf_preview",
    );
  }

  for (const migrationUrl of migrationUrls) {
    const migration = await readFile(migrationUrl, "utf8");
    for (const statement of migration.split(";").map((part) => part.trim()).filter(Boolean)) {
      await database.query(statement);
    }
  }
  const sourceMigration = (await readFile(sourceMigrationUrl, "utf8"))
    .split(";")
    .map((statement) => statement.trim())
    .filter(Boolean);
  const [sourceColumn] = await database.query(
    "SHOW COLUMNS FROM saved_quotations LIKE 'source_quotation_id'",
  );
  if (sourceColumn.length === 0) {
    await database.query(sourceMigration[0]);
  }
  const [sourceIndex] = await database.query(
    "SHOW INDEX FROM saved_quotations WHERE Key_name = 'uq_saved_quotations_user_source'",
  );
  if (sourceIndex.length === 0) {
    await database.query(sourceMigration[1]);
  }
  const [quotationStatusColumn] = await database.query(
    "SHOW COLUMNS FROM saved_quotations LIKE 'status'",
  );
  if (quotationStatusColumn.length === 0) {
    await database.query(await readFile(quotationStatusMigrationUrl, "utf8"));
  }
  const [cancellationReasonColumn] = await database.query(
    "SHOW COLUMNS FROM saved_quotations LIKE 'cancellation_reason'",
  );
  if (cancellationReasonColumn.length === 0) {
    await database.query(await readFile(cancellationReasonMigrationUrl, "utf8"));
  }
  const followUpMigrationStatements = (await readFile(followUpMigrationUrl, "utf8"))
    .split(";")
    .map((statement) => statement.trim())
    .filter(Boolean);
  const [followUpStatusColumn] = await database.query(
    "SHOW COLUMNS FROM saved_quotations LIKE 'status'",
  );
  if (!followUpStatusColumn[0]?.Type.includes("'Follow-up'")) {
    await database.query(followUpMigrationStatements[0]);
  }
  const [nextFollowUpColumn] = await database.query(
    "SHOW COLUMNS FROM saved_quotations LIKE 'next_follow_up'",
  );
  if (nextFollowUpColumn.length === 0) {
    await database.query(followUpMigrationStatements[1]);
  }
  const [followUpNoteColumn] = await database.query(
    "SHOW COLUMNS FROM saved_quotations LIKE 'follow_up_note'",
  );
  if (followUpNoteColumn.length === 0) {
    await database.query(followUpMigrationStatements[2]);
  }
  const followUpsMigrationStatements = (await readFile(followUpsMigrationUrl, "utf8"))
    .split(";")
    .map((statement) => statement.trim())
    .filter(Boolean);
  const [followUpsTable] = await database.query(
    "SHOW TABLES LIKE 'saved_quotation_follow_ups'",
  );
  if (followUpsTable.length === 0) {
    await database.query(followUpsMigrationStatements[0]);
  }
  await database.query(followUpsMigrationStatements[1]);
  const [quotationImageColumn] = await database.query(
    "SHOW COLUMNS FROM quotation_pdf_preview LIKE 'quotation_image_url'",
  );
  if (quotationImageColumn.length === 0) {
    await database.query(await readFile(quotationImageMigrationUrl, "utf8"));
  }
  const [quotationImagesColumn] = await database.query(
    "SHOW COLUMNS FROM quotation_pdf_preview LIKE 'quotation_image_urls'",
  );
  if (quotationImagesColumn.length === 0) {
    await database.query(await readFile(quotationImagesMigrationUrl, "utf8"));
  }
  console.log("Business document and saved quotation tables are ready.");
} finally {
  await database.end();
}
