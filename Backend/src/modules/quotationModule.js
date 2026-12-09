import { database } from "../config/database.js";
import { parseJsonValue } from "./businessDocumentUtils.js";
import { allocateBusinessCode } from "./businessCodeModule.js";

const quotationColumns = `
  q.id,
  q.business_code AS businessCode,
  q.quote_number AS quoteNumber,
  DATE_FORMAT(q.issue_date, '%Y-%m-%d') AS issueDate,
  q.valid_days AS validDays,
  q.customer_name AS customerName,
  q.customer_address AS customerAddress,
  q.customer_mobile AS customerMobile,
  q.customer_email AS customerEmail,
  q.customer_gst_no AS customerGstNo,
  q.quotation_image_url AS quotationImageUrl,
  q.quotation_image_urls AS quotationImageUrls,
  q.profile_snapshot AS profileSnapshot,
  q.subtotal,
  q.technician_charges AS technicianCharges,
  q.cgst_rate AS cgstRate,
  q.cgst_amount AS cgstAmount,
  q.sgst_rate AS sgstRate,
  q.sgst_amount AS sgstAmount,
  q.round_off AS roundOff,
  q.total_amount AS totalAmount,
  q.amount_in_words AS amountInWords,
  q.created_at AS createdAt
`;

const itemColumns = `
  id,
  system_type AS systemType,
  width_cm AS widthCm,
  height_cm AS heightCm,
  width_ft AS widthFt,
  height_ft AS heightFt,
  square_feet AS squareFeet,
  quantity,
  total_square_feet AS totalSquareFeet,
  rate,
  amount,
  remark
`;

function mapItem(item) {
  return {
    ...item,
    widthCm: Number(item.widthCm),
    heightCm: Number(item.heightCm),
    widthFt: Number(item.widthFt),
    heightFt: Number(item.heightFt),
    squareFeet: Number(item.squareFeet),
    quantity: Number(item.quantity),
    totalSquareFeet: Number(item.totalSquareFeet),
    rate: Number(item.rate),
    amount: Number(item.amount),
  };
}

function mapQuotation(row, items = []) {
  const storedImageUrls = parseJsonValue(
    row.quotationImageUrls,
    "Quotation images",
  );
  const quotationImageUrls =
    storedImageUrls === null ||
    (Array.isArray(storedImageUrls) && storedImageUrls.length === 0)
      ? row.quotationImageUrl
        ? [row.quotationImageUrl]
        : []
      : storedImageUrls;
  if (
    !Array.isArray(quotationImageUrls) ||
    !quotationImageUrls.every((url) => typeof url === "string")
  ) {
    throw new Error("Quotation images are invalid.");
  }

  return {
    ...row,
    id: Number(row.id),
    quotationImageUrls,
    profileSnapshot: parseJsonValue(row.profileSnapshot, "Quotation business profile"),
    subtotal: Number(row.subtotal),
    technicianCharges: Number(row.technicianCharges),
    cgstRate: Number(row.cgstRate),
    cgstAmount: Number(row.cgstAmount),
    sgstRate: Number(row.sgstRate),
    sgstAmount: Number(row.sgstAmount),
    roundOff: Number(row.roundOff),
    totalAmount: Number(row.totalAmount),
    items: items.map(mapItem),
  };
}

async function findItems(userId, quoteIds, connection = database) {
  if (quoteIds.length === 0) return [];
  const placeholders = quoteIds.map(() => "?").join(", ");
  const [rows] = await connection.execute(
    `SELECT quotation_id AS quotationId, ${itemColumns}
     FROM quotation_items
     WHERE user_id = ? AND quotation_id IN (${placeholders})
     ORDER BY id`,
    [userId, ...quoteIds],
  );
  return rows;
}

async function findQuotation(userId, id, connection = database) {
  const [rows] = await connection.execute(
    `SELECT ${quotationColumns}
     FROM quotation_pdf_preview q
     WHERE q.id = ? AND q.user_id = ?
     LIMIT 1`,
    [id, userId],
  );
  if (!rows[0]) return null;
  const items = await findItems(userId, [id], connection);
  return mapQuotation(rows[0], items);
}

export async function listQuotations(userId) {
  const [rows] = await database.execute(
    `SELECT ${quotationColumns}
     FROM quotation_pdf_preview q
     WHERE q.user_id = ?
     ORDER BY q.issue_date DESC, q.id DESC`,
    [userId],
  );
  if (rows.length === 0) return [];

  const items = await findItems(
    userId,
    rows.map((row) => Number(row.id)),
  );
  const itemsByQuotation = new Map();
  for (const item of items) {
    const quotationItems = itemsByQuotation.get(Number(item.quotationId)) || [];
    quotationItems.push(item);
    itemsByQuotation.set(Number(item.quotationId), quotationItems);
  }
  const quotations = rows.map((row) =>
    mapQuotation(row, itemsByQuotation.get(Number(row.id)) || []),
  );
  return quotations;
}

export async function getQuotation(userId, id) {
  return findQuotation(userId, id);
}

export async function getQuotationsByIds(userId, ids) {
  if (ids.length === 0) return [];
  const placeholders = ids.map(() => "?").join(", ");
  const [rows] = await database.execute(
    `SELECT ${quotationColumns}
     FROM quotation_pdf_preview q
     WHERE q.user_id = ? AND q.id IN (${placeholders})
     ORDER BY q.issue_date DESC, q.id DESC`,
    [userId, ...ids],
  );
  if (rows.length === 0) return [];

  const items = await findItems(
    userId,
    rows.map((row) => Number(row.id)),
  );
  const itemsByQuotation = new Map();
  for (const item of items) {
    const quotationItems = itemsByQuotation.get(Number(item.quotationId)) || [];
    quotationItems.push(item);
    itemsByQuotation.set(Number(item.quotationId), quotationItems);
  }
  return rows.map((row) =>
    mapQuotation(row, itemsByQuotation.get(Number(row.id)) || []),
  );
}

export async function createQuotation(userId, fields, calculation, profile) {
  const connection = await database.getConnection();
  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;
    const [result] = await connection.execute(
      `INSERT INTO quotation_pdf_preview
        (user_id, quote_number, issue_date, valid_days, customer_name,
         customer_address, customer_mobile, customer_email, customer_gst_no,
         quotation_image_url, quotation_image_urls, profile_snapshot, subtotal, technician_charges, cgst_rate, cgst_amount,
         sgst_rate, sgst_amount, round_off, total_amount, amount_in_words)
       VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        fields.issueDate,
        fields.validDays,
        fields.customerName,
        fields.customerAddress,
        fields.customerMobile,
        fields.customerEmail,
        fields.customerGstNo,
        fields.quotationImageUrl || null,
        JSON.stringify(fields.quotationImageUrls || []),
        JSON.stringify(profile),
        calculation.subtotal,
        calculation.technicianCharges,
        calculation.cgstRate,
        calculation.cgstAmount,
        calculation.sgstRate,
        calculation.sgstAmount,
        calculation.roundOff,
        calculation.totalAmount,
        calculation.amountInWords,
      ],
    );

    const issueYear = Number(fields.issueDate.slice(0, 4));
    const issueMonth = Number(fields.issueDate.slice(5, 7));
    const fiscalYearStart = issueMonth >= 4 ? issueYear : issueYear - 1;
    const quoteNumber =
      `OE-${String(result.insertId).padStart(4, "0")}-${fiscalYearStart}-${fiscalYearStart + 1}`;
    const businessCode = await allocateBusinessCode(
      connection,
      userId,
      "quotation",
    );
    await connection.execute(
      "UPDATE quotation_pdf_preview SET quote_number = ?, business_code = ? WHERE id = ? AND user_id = ?",
      [quoteNumber, businessCode, result.insertId, userId],
    );

    for (const item of calculation.items) {
      await connection.execute(
        `INSERT INTO quotation_items
          (quotation_id, user_id, system_type, width_cm, height_cm, width_ft,
           height_ft, square_feet, quantity, total_square_feet, rate, amount, remark)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          result.insertId,
          userId,
          item.systemType,
          item.widthCm,
          item.heightCm,
          item.widthFt,
          item.heightFt,
          item.squareFeet,
          item.quantity,
          item.totalSquareFeet,
          item.rate,
          item.amount,
          item.remark,
        ],
      );
    }

    const quotation = await findQuotation(userId, result.insertId, connection);
    if (!quotation) throw new Error("Created quotation could not be loaded.");
    await connection.commit();
    transactionStarted = false;
    return quotation;
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function updateQuotation(userId, id, fields, calculation, profile) {
  const connection = await database.getConnection();
  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;
    const [existingRows] = await connection.execute(
      "SELECT id FROM quotation_pdf_preview WHERE id = ? AND user_id = ? LIMIT 1",
      [id, userId],
    );
    if (existingRows.length === 0) {
      await connection.rollback();
      transactionStarted = false;
      return null;
    }

    await connection.execute(
      `UPDATE quotation_pdf_preview
       SET issue_date = ?, valid_days = ?, customer_name = ?,
           customer_address = ?, customer_mobile = ?, customer_email = ?,
           customer_gst_no = ?, quotation_image_url = ?, quotation_image_urls = ?,
           profile_snapshot = ?, subtotal = ?,
           technician_charges = ?, cgst_rate = ?, cgst_amount = ?,
           sgst_rate = ?, sgst_amount = ?, round_off = ?, total_amount = ?,
           amount_in_words = ?
       WHERE id = ? AND user_id = ?`,
      [
        fields.issueDate,
        fields.validDays,
        fields.customerName,
        fields.customerAddress,
        fields.customerMobile,
        fields.customerEmail,
        fields.customerGstNo,
        fields.quotationImageUrl || null,
        JSON.stringify(fields.quotationImageUrls || []),
        JSON.stringify(profile),
        calculation.subtotal,
        calculation.technicianCharges,
        calculation.cgstRate,
        calculation.cgstAmount,
        calculation.sgstRate,
        calculation.sgstAmount,
        calculation.roundOff,
        calculation.totalAmount,
        calculation.amountInWords,
        id,
        userId,
      ],
    );
    await connection.execute(
      "DELETE FROM quotation_items WHERE quotation_id = ? AND user_id = ?",
      [id, userId],
    );

    for (const item of calculation.items) {
      await connection.execute(
        `INSERT INTO quotation_items
          (quotation_id, user_id, system_type, width_cm, height_cm, width_ft,
           height_ft, square_feet, quantity, total_square_feet, rate, amount, remark)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          userId,
          item.systemType,
          item.widthCm,
          item.heightCm,
          item.widthFt,
          item.heightFt,
          item.squareFeet,
          item.quantity,
          item.totalSquareFeet,
          item.rate,
          item.amount,
          item.remark,
        ],
      );
    }

    const quotation = await findQuotation(userId, id, connection);
    if (!quotation) throw new Error("Updated quotation could not be loaded.");
    await connection.commit();
    transactionStarted = false;
    return quotation;
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function deleteQuotation(userId, id) {
  const [result] = await database.execute(
    "DELETE FROM quotation_pdf_preview WHERE id = ? AND user_id = ?",
    [id, userId],
  );
  return result.affectedRows > 0;
}
