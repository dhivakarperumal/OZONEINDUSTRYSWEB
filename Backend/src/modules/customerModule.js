import { database } from "../config/database.js";

const customerFields = `
  id,
  customer_id AS customerId,
  customer_name AS customerName,
  mobile_number AS mobileNumber,
  alternate_mobile_number AS alternateMobileNumber,
  email,
  door_number AS doorNumber,
  street_name AS streetName,
  area_locality AS areaLocality,
  city,
  district,
  state,
  country,
  notes,
  status,
  created_at AS createdAt,
  updated_at AS updatedAt
`;

async function findCustomer(userId, customerId, connection = database) {
  const [rows] = await connection.execute(
    `SELECT ${customerFields}
     FROM customers
     WHERE customer_id = ? AND user_id = ?
     LIMIT 1`,
    [customerId, userId],
  );
  return rows[0] || null;
}

export async function findCustomerByMobile(
  userId,
  mobileNumber,
  connection = database,
  lock = false,
) {
  const [rows] = await connection.execute(
    `SELECT ${customerFields}
     FROM customers
     WHERE user_id = ? AND mobile_number = ?
     LIMIT 1${lock ? " FOR UPDATE" : ""}`,
    [userId, mobileNumber],
  );
  return rows[0] || null;
}

export async function listCustomers(userId, { search = "", status = "All" } = {}) {
  const conditions = ["user_id = ?"];
  const values = [userId];

  if (status !== "All") {
    conditions.push("status = ?");
    values.push(status);
  }
  if (search) {
    conditions.push("(customer_name LIKE ? OR customer_id LIKE ? OR mobile_number LIKE ?)");
    const searchTerm = `%${search}%`;
    values.push(searchTerm, searchTerm, searchTerm);
  }

  const [rows] = await database.execute(
    `SELECT ${customerFields}
     FROM customers
     WHERE ${conditions.join(" AND ")}
     ORDER BY id DESC`,
    values,
  );
  return rows;
}

export async function getCustomer(userId, customerId) {
  return findCustomer(userId, customerId);
}

export async function createCustomerWithinTransaction(connection, userId, fields) {
  const [result] = await connection.execute(
    `INSERT INTO customers
      (customer_id, user_id, customer_name, mobile_number, alternate_mobile_number,
       email, door_number, street_name, area_locality, city, district, state,
       country, notes, status)
     VALUES (NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      userId,
      fields.customerName,
      fields.mobileNumber,
      fields.alternateMobileNumber,
      fields.email,
      fields.doorNumber,
      fields.streetName,
      fields.areaLocality,
      fields.city,
      fields.district,
      fields.state,
      fields.country,
      fields.notes,
      fields.status,
    ],
  );

  const generatedCustomerId = `CUS${String(result.insertId).padStart(4, "0")}`;
  await connection.execute(
    "UPDATE customers SET customer_id = ? WHERE id = ? AND user_id = ?",
    [generatedCustomerId, result.insertId, userId],
  );

  const customer = await findCustomer(userId, generatedCustomerId, connection);
  if (!customer) throw new Error("Created customer could not be loaded.");
  return customer;
}

export async function createCustomer(userId, fields) {
  const connection = await database.getConnection();
  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;
    const customer = await createCustomerWithinTransaction(connection, userId, fields);
    await connection.commit();
    transactionStarted = false;
    return customer;
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function updateCustomer(userId, customerId, fields) {
  await database.execute(
    `UPDATE customers
     SET customer_name = ?, mobile_number = ?, alternate_mobile_number = ?, email = ?,
         door_number = ?, street_name = ?, area_locality = ?, city = ?, district = ?,
         state = ?, country = ?, notes = ?, status = ?,
         updated_at = CURRENT_TIMESTAMP(3)
     WHERE customer_id = ? AND user_id = ?`,
    [
      fields.customerName,
      fields.mobileNumber,
      fields.alternateMobileNumber,
      fields.email,
      fields.doorNumber,
      fields.streetName,
      fields.areaLocality,
      fields.city,
      fields.district,
      fields.state,
      fields.country,
      fields.notes,
      fields.status,
      customerId,
      userId,
    ],
  );
  return findCustomer(userId, customerId);
}

export async function deleteCustomer(userId, customerId) {
  const customer = await findCustomer(userId, customerId);
  if (!customer) return null;

  await database.execute(
    "DELETE FROM customers WHERE customer_id = ? AND user_id = ?",
    [customerId, userId],
  );
  return customer;
}
