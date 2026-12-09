import { randomBytes } from "node:crypto";
import { database } from "../config/database.js";

const quotationProductFields = `
  id,
  product_id AS productId,
  product_name AS productName,
  square_fit_price AS squareFitPrice,
  created_at AS createdAt,
  updated_at AS updatedAt
`;

function formatProductId(id) {
  return `PR${String(id).padStart(3, "0")}`;
}

export async function listQuotationProducts({
  search,
  sort,
  page,
  pageSize,
}) {
  const where = search
    ? "WHERE product_id LIKE ? OR product_name LIKE ?"
    : "";
  const searchValue = `%${search}%`;
  const values = search ? [searchValue, searchValue] : [];
  const offset = (page - 1) * pageSize;
  const direction = sort === "oldest" ? "ASC" : "DESC";

  const [countResult, productResult, sequenceResult] = await Promise.all([
    database.execute(
      `SELECT COUNT(*) AS total FROM quotationproducts ${where}`,
      values,
    ),
    database.execute(
      `SELECT ${quotationProductFields}
       FROM quotationproducts
       ${where}
       ORDER BY created_at ${direction}, id ${direction}
       LIMIT ? OFFSET ?`,
      [...values, pageSize, offset],
    ),
    database.execute(
      `SELECT AUTO_INCREMENT AS nextId
       FROM information_schema.TABLES
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'quotationproducts'`,
    ),
  ]);
  const products = productResult[0];
  const total = Number(countResult[0][0].total);
  const nextId = Number(sequenceResult[0][0]?.nextId || 1);

  return {
    products,
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
    },
    nextProductId: formatProductId(nextId),
  };
}

export async function getQuotationProduct(id) {
  const [rows] = await database.execute(
    `SELECT ${quotationProductFields}
     FROM quotationproducts
     WHERE id = ?
     LIMIT 1`,
    [id],
  );
  return rows[0] || null;
}

export async function createQuotationProduct({ productName, squareFitPrice }) {
  const connection = await database.getConnection();
  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;
    const temporaryId = `TMP${randomBytes(10).toString("hex")}`;
    const [result] = await connection.execute(
      `INSERT INTO quotationproducts
        (product_id, product_name, square_fit_price)
       VALUES (?, ?, ?)`,
      [temporaryId, productName, squareFitPrice],
    );
    const productId = formatProductId(result.insertId);
    await connection.execute(
      "UPDATE quotationproducts SET product_id = ? WHERE id = ?",
      [productId, result.insertId],
    );
    const product = await getQuotationProductWithConnection(
      connection,
      result.insertId,
    );
    if (!product) throw new Error("Created quotation product could not be loaded.");
    await connection.commit();
    transactionStarted = false;
    return product;
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function getQuotationProductWithConnection(connection, id) {
  const [rows] = await connection.execute(
    `SELECT ${quotationProductFields}
     FROM quotationproducts
     WHERE id = ?
     LIMIT 1`,
    [id],
  );
  return rows[0] || null;
}

export async function updateQuotationProduct(
  id,
  { productName, squareFitPrice },
) {
  await database.execute(
    `UPDATE quotationproducts
     SET product_name = ?, square_fit_price = ?, updated_at = CURRENT_TIMESTAMP(3)
     WHERE id = ?`,
    [productName, squareFitPrice, id],
  );
  return getQuotationProduct(id);
}

export async function deleteQuotationProduct(id) {
  const [result] = await database.execute(
    "DELETE FROM quotationproducts WHERE id = ?",
    [id],
  );
  return result.affectedRows === 1;
}
