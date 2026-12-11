const quotationReferenceSequence = "quotation_reference";
const firstQuotationReferenceNumber = 1001;

export function formatQuotationReference(sequence, issueDate) {
  if (!Number.isSafeInteger(sequence) || sequence < firstQuotationReferenceNumber) {
    throw new Error("Quotation reference sequence is invalid.");
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(issueDate)) {
    throw new Error("Quotation issue date is invalid.");
  }

  const issueYear = Number(issueDate.slice(0, 4));
  const issueMonth = Number(issueDate.slice(5, 7));
  if (issueMonth < 1 || issueMonth > 12) {
    throw new Error("Quotation issue date is invalid.");
  }
  const fiscalYearStart = issueMonth >= 4 ? issueYear : issueYear - 1;
  return `OE-${sequence}-${fiscalYearStart}-${fiscalYearStart + 1}`;
}

export async function allocateQuotationReference(connection, userId, issueDate) {
  await connection.execute(
    `INSERT INTO business_code_sequences (user_id, code_type, next_value)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE next_value = business_code_sequences.next_value`,
    [userId, quotationReferenceSequence, firstQuotationReferenceNumber],
  );
  const [rows] = await connection.execute(
    `SELECT next_value AS nextValue
     FROM business_code_sequences
     WHERE user_id = ? AND code_type = ?
     FOR UPDATE`,
    [userId, quotationReferenceSequence],
  );
  const sequence = Number(rows[0]?.nextValue);
  if (!Number.isSafeInteger(sequence) || sequence < firstQuotationReferenceNumber) {
    throw new Error("Quotation reference sequence is invalid.");
  }
  await connection.execute(
    `UPDATE business_code_sequences
     SET next_value = ?
     WHERE user_id = ? AND code_type = ?`,
    [sequence + 1, userId, quotationReferenceSequence],
  );
  return formatQuotationReference(sequence, issueDate);
}
