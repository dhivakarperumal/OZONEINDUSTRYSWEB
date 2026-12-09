import { database } from "../config/database.js";
import {
  amountInWords,
  parseJsonValue,
  roundMoney,
} from "./businessDocumentUtils.js";

const receiptColumns = `
  r.id,
  r.receipt_number AS receiptNumber,
  DATE_FORMAT(r.receipt_date, '%Y-%m-%d') AS receiptDate,
  r.quotation_id AS quotationId,
  q.quote_number AS quoteNumber,
  r.customer_name AS customerName,
  r.customer_address AS customerAddress,
  r.customer_mobile AS customerMobile,
  r.customer_email AS customerEmail,
  r.amount,
  r.amount_in_words AS amountInWords,
  r.payment_method AS paymentMethod,
  r.transaction_reference AS transactionReference,
  r.remarks,
  r.profile_snapshot AS profileSnapshot,
  r.created_at AS createdAt
`;

function mapReceipt(row) {
  return {
    ...row,
    id: Number(row.id),
    quotationId: row.quotationId === null ? null : Number(row.quotationId),
    amount: Number(row.amount),
    profileSnapshot: parseJsonValue(row.profileSnapshot, "Receipt business profile"),
  };
}

export async function listReceipts(userId) {
  const [rows] = await database.execute(
    `SELECT ${receiptColumns}
     FROM payment_receipts r
     LEFT JOIN quotation_pdf_preview q ON q.id = r.quotation_id AND q.user_id = r.user_id
     WHERE r.user_id = ?
     ORDER BY r.receipt_date DESC, r.id DESC`,
    [userId],
  );
  return rows.map(mapReceipt);
}

export async function createReceipt(userId, fields, profile) {
  const connection = await database.getConnection();
  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;

    if (fields.quotationId !== null) {
      const [quotes] = await connection.execute(
        "SELECT id FROM quotation_pdf_preview WHERE id = ? AND user_id = ? LIMIT 1",
        [fields.quotationId, userId],
      );
      if (quotes.length === 0) {
        await connection.rollback();
        transactionStarted = false;
        return null;
      }
    }

    const amount = roundMoney(fields.amount);
    const [result] = await connection.execute(
      `INSERT INTO payment_receipts
        (user_id, receipt_number, receipt_date, quotation_id, customer_name,
         customer_address, customer_mobile, customer_email, amount, amount_in_words,
         payment_method, transaction_reference, remarks, profile_snapshot)
       VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        fields.receiptDate,
        fields.quotationId,
        fields.customerName,
        fields.customerAddress,
        fields.customerMobile,
        fields.customerEmail,
        amount,
        amountInWords(amount),
        fields.paymentMethod,
        fields.transactionReference,
        fields.remarks,
        JSON.stringify(profile),
      ],
    );

    const receiptNumber =
      `REC-${fields.receiptDate.slice(0, 4)}-${String(result.insertId).padStart(6, "0")}`;
    await connection.execute(
      "UPDATE payment_receipts SET receipt_number = ? WHERE id = ? AND user_id = ?",
      [receiptNumber, result.insertId, userId],
    );

    const [rows] = await connection.execute(
      `SELECT ${receiptColumns}
       FROM payment_receipts r
       LEFT JOIN quotation_pdf_preview q ON q.id = r.quotation_id AND q.user_id = r.user_id
       WHERE r.id = ? AND r.user_id = ?
       LIMIT 1`,
      [result.insertId, userId],
    );
    if (!rows[0]) throw new Error("Created receipt could not be loaded.");
    const receipt = mapReceipt(rows[0]);

    await connection.commit();
    transactionStarted = false;
    return receipt;
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function deleteReceipt(userId, id) {
  const [result] = await database.execute(
    "DELETE FROM payment_receipts WHERE id = ? AND user_id = ?",
    [id, userId],
  );
  return result.affectedRows > 0;
}
