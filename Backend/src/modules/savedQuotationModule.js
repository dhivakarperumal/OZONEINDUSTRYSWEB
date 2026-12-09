import { database } from "../config/database.js";
import { parseJsonValue } from "./businessDocumentUtils.js";
import { upsertCustomerFromQuotationWithinTransaction } from "./customerModule.js";
import { getExclusiveEndDate } from "./dateRange.js";
import { allocateBusinessCode } from "./businessCodeModule.js";

function mapQuotation(row) {
  const quotationData = parseJsonValue(
    row.quotationData,
    "Saved quotation details",
  );
  if (!quotationData || typeof quotationData !== "object" || Array.isArray(quotationData)) {
    throw new Error("Saved quotation details are invalid.");
  }

  return {
    ...quotationData,
    id: Number(row.id),
    businessCode: row.businessCode,
    quoteNumber: row.quoteNumber,
    issueDate:
      typeof quotationData.issueDate === "string"
        ? quotationData.issueDate
        : String(row.issueDate).slice(0, 10),
    customerName: row.customerName,
    status: row.status || "Pending",
    cancellationReason: row.cancellationReason || "",
    nextFollowUpDate: row.nextFollowUpDate || "",
    followUpNote: row.followUpNote || "",
    createdAt: row.createdAt,
  };
}

async function attachFollowUps(userId, rows) {
  const quotations = rows.map(mapQuotation);
  if (quotations.length === 0) return quotations;

  const quotationIds = quotations.map((quotation) => quotation.id);
  const placeholders = quotationIds.map(() => "?").join(", ");
  const [followUpRows] = await database.execute(
    `SELECT id, quotation_id AS quotationId,
            DATE_FORMAT(follow_up_date, '%Y-%m-%d') AS date,
            note, created_at AS createdAt
     FROM saved_quotation_follow_ups
     WHERE user_id = ? AND quotation_id IN (${placeholders})
     ORDER BY id`,
    [userId, ...quotationIds],
  );
  const followUpsByQuotation = new Map();
  for (const row of followUpRows) {
    const followUps = followUpsByQuotation.get(Number(row.quotationId)) || [];
    followUps.push({
      id: Number(row.id),
      date: row.date,
      note: row.note || "",
      createdAt: row.createdAt,
    });
    followUpsByQuotation.set(Number(row.quotationId), followUps);
  }

  return quotations.map((quotation) => {
    const followUps = followUpsByQuotation.get(quotation.id) || [];
    if (followUps.length === 0 && quotation.nextFollowUpDate) {
      followUps.push({
        id: `legacy-${quotation.id}`,
        date: quotation.nextFollowUpDate,
        note: quotation.followUpNote,
      });
    }
    return { ...quotation, followUps };
  });
}

export async function listSavedQuotations(userId, dateRange = null) {
  const conditions = ["user_id = ?"];
  const values = [userId];
  if (dateRange) {
    conditions.push("issue_date BETWEEN ? AND ?");
    values.push(dateRange.startDate, dateRange.endDate);
  }
  const [rows] = await database.execute(
    `SELECT id, business_code AS businessCode,
            quote_number AS quoteNumber,
            DATE_FORMAT(issue_date, '%Y-%m-%d') AS issueDate,
            customer_name AS customerName,
            status,
            cancellation_reason AS cancellationReason,
            DATE_FORMAT(next_follow_up, '%Y-%m-%d') AS nextFollowUpDate,
            follow_up_note AS followUpNote,
            quotation_data AS quotationData, created_at AS createdAt
     FROM saved_quotations
     WHERE ${conditions.join(" AND ")}
     ORDER BY issue_date DESC, id DESC`,
    values,
  );
  return attachFollowUps(userId, rows);
}

export async function getSavedQuotation(userId, id) {
  const [rows] = await database.execute(
    `SELECT id, business_code AS businessCode,
            quote_number AS quoteNumber,
            DATE_FORMAT(issue_date, '%Y-%m-%d') AS issueDate,
            customer_name AS customerName,
            status,
            cancellation_reason AS cancellationReason,
            DATE_FORMAT(next_follow_up, '%Y-%m-%d') AS nextFollowUpDate,
            follow_up_note AS followUpNote,
            quotation_data AS quotationData, created_at AS createdAt
     FROM saved_quotations
     WHERE id = ? AND user_id = ?
     LIMIT 1`,
    [id, userId],
  );
  if (!rows[0]) return null;
  const [quotation] = await attachFollowUps(userId, rows);
  return quotation;
}

export async function createSavedQuotation(
  userId,
  fields,
  calculation,
  profile,
) {
  const connection = await database.getConnection();
  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;
    const businessCode = await allocateBusinessCode(
      connection,
      userId,
      "quotation",
    );
    const [result] = await connection.execute(
      `INSERT INTO saved_quotations
        (user_id, quote_number, business_code, issue_date, customer_name, status, quotation_data)
       VALUES (?, NULL, ?, ?, ?, 'Pending', ?)`,
      [
        userId,
        businessCode,
        fields.issueDate,
        fields.customerName,
        JSON.stringify({
          ...fields,
          ...calculation,
          profileSnapshot: profile,
        }),
      ],
    );

    const issueYear = Number(fields.issueDate.slice(0, 4));
    const issueMonth = Number(fields.issueDate.slice(5, 7));
    const fiscalYearStart = issueMonth >= 4 ? issueYear : issueYear - 1;
    const quoteNumber =
      `OE-N-${String(result.insertId).padStart(4, "0")}-${fiscalYearStart}-${fiscalYearStart + 1}`;
    await connection.execute(
      "UPDATE saved_quotations SET quote_number = ? WHERE id = ? AND user_id = ?",
      [quoteNumber, result.insertId, userId],
    );

    const customerSyncStatus = await upsertCustomerFromQuotationWithinTransaction(
      connection,
      userId,
      fields,
    );

    const [rows] = await connection.execute(
      `SELECT id, business_code AS businessCode,
              quote_number AS quoteNumber,
              DATE_FORMAT(issue_date, '%Y-%m-%d') AS issueDate,
              customer_name AS customerName,
              status,
              cancellation_reason AS cancellationReason,
              DATE_FORMAT(next_follow_up, '%Y-%m-%d') AS nextFollowUpDate,
              follow_up_note AS followUpNote,
              quotation_data AS quotationData, created_at AS createdAt
       FROM saved_quotations
       WHERE id = ? AND user_id = ?
       LIMIT 1`,
      [result.insertId, userId],
    );
    if (!rows[0]) throw new Error("Created quotation could not be loaded.");

    await connection.commit();
    transactionStarted = false;
    const [quotation] = await attachFollowUps(userId, rows);
    return {
      quotation,
      customerSyncStatus,
    };
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function copyLegacyQuotations(userId, quotations) {
  const connection = await database.getConnection();
  let transactionStarted = false;
  let copiedCount = 0;
  let alreadyCopiedCount = 0;

  try {
    await connection.beginTransaction();
    transactionStarted = true;

    for (const quotation of quotations) {
      const sourceQuotationId = Number(quotation.id);
      const [existingRows] = await connection.execute(
        `SELECT id
         FROM saved_quotations
         WHERE user_id = ? AND source_quotation_id = ?
         LIMIT 1`,
        [userId, sourceQuotationId],
      );
      if (existingRows[0]) {
        alreadyCopiedCount += 1;
        continue;
      }

      const quotationData = { ...quotation };
      delete quotationData.id;
      delete quotationData.createdAt;
      const businessCode = await allocateBusinessCode(
        connection,
        userId,
        "quotation",
      );

      await connection.execute(
        `INSERT INTO saved_quotations
          (user_id, quote_number, business_code, issue_date, customer_name,
           quotation_data, source_quotation_id)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          userId,
          quotation.quoteNumber,
          businessCode,
          quotation.issueDate,
          quotation.customerName,
          JSON.stringify(quotationData),
          sourceQuotationId,
        ],
      );
      copiedCount += 1;
    }

    await connection.commit();
    transactionStarted = false;
    return { copiedCount, alreadyCopiedCount };
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function deleteSavedQuotation(userId, id) {
  const [result] = await database.execute(
    "DELETE FROM saved_quotations WHERE id = ? AND user_id = ?",
    [id, userId],
  );
  return result.affectedRows > 0;
}

export async function updateSavedQuotation(
  userId,
  id,
  fields,
  calculation,
  profile,
) {
  const connection = await database.getConnection();
  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;

    const [existingRows] = await connection.execute(
      "SELECT id FROM saved_quotations WHERE id = ? AND user_id = ? LIMIT 1",
      [id, userId],
    );
    if (!existingRows[0]) {
      await connection.rollback();
      transactionStarted = false;
      return null;
    }

    await connection.execute(
      `UPDATE saved_quotations
       SET issue_date = ?, customer_name = ?, quotation_data = ?
       WHERE id = ? AND user_id = ?`,
      [
        fields.issueDate,
        fields.customerName,
        JSON.stringify({
          ...fields,
          ...calculation,
          profileSnapshot: profile,
        }),
        id,
        userId,
      ],
    );

    await upsertCustomerFromQuotationWithinTransaction(
      connection,
      userId,
      fields,
    );

    await connection.commit();
    transactionStarted = false;
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  return getSavedQuotation(userId, id);
}

export async function updateSavedQuotationStatus(
  userId,
  id,
  status,
  cancellationReason = "",
  followUps = [],
) {
  const connection = await database.getConnection();
  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;
    const [existingRows] = await connection.execute(
      "SELECT id FROM saved_quotations WHERE id = ? AND user_id = ? LIMIT 1",
      [id, userId],
    );
    if (!existingRows[0]) {
      await connection.rollback();
      transactionStarted = false;
      return null;
    }

    const firstFollowUp = status === "Follow-up" ? followUps[0] : null;
    await connection.execute(
      `UPDATE saved_quotations
       SET status = ?, cancellation_reason = ?, next_follow_up = ?, follow_up_note = ?
       WHERE id = ? AND user_id = ?`,
      [
        status,
        status === "Cancelled" ? cancellationReason : null,
        firstFollowUp?.date || null,
        firstFollowUp?.note || null,
        id,
        userId,
      ],
    );

    if (status === "Follow-up") {
      await connection.execute(
        "DELETE FROM saved_quotation_follow_ups WHERE quotation_id = ? AND user_id = ?",
        [id, userId],
      );
      for (const followUp of followUps) {
        await connection.execute(
          `INSERT INTO saved_quotation_follow_ups
            (user_id, quotation_id, follow_up_date, note)
           VALUES (?, ?, ?, ?)`,
          [userId, id, followUp.date, followUp.note],
        );
      }
    }

    await connection.commit();
    transactionStarted = false;
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  return getSavedQuotation(userId, id);
}
