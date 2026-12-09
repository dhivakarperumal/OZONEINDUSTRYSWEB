import { database } from "../config/database.js";
import { getExclusiveEndDate } from "./dateRange.js";
import { allocateBusinessCode } from "./businessCodeModule.js";

const customerFields = `
  id,
  customer_id AS customerId,
  business_code AS businessCode,
  customer_name AS customerName,
  mobile_number AS mobileNumber,
  alternate_mobile_number AS alternateMobileNumber,
  email,
  gst_number AS gstNumber,
  full_address AS fullAddress,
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

export async function listCustomers(
  userId,
  { search = "", status = "All", dateRange = null } = {},
) {
  const conditions = ["user_id = ?"];
  const values = [userId];

  if (dateRange) {
    conditions.push(
      "created_at >= CONVERT_TZ(?, '+05:30', @@session.time_zone)",
      "created_at < CONVERT_TZ(?, '+05:30', @@session.time_zone)",
    );
    values.push(
      `${dateRange.startDate} 00:00:00`,
      `${getExclusiveEndDate(dateRange.endDate)} 00:00:00`,
    );
  }
  if (status !== "All") {
    conditions.push("status = ?");
    values.push(status);
  }
  if (search) {
    conditions.push(
      "(customer_name LIKE ? OR customer_id LIKE ? OR mobile_number LIKE ? OR gst_number LIKE ? OR full_address LIKE ?)",
    );
    const searchTerm = `%${search}%`;
    values.push(searchTerm, searchTerm, searchTerm, searchTerm, searchTerm);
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
       email, gst_number, full_address, door_number, street_name, area_locality,
       city, district, state, country, notes, status)
     VALUES (NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      userId,
      fields.customerName,
      fields.mobileNumber,
      fields.alternateMobileNumber,
      fields.email,
      fields.gstNumber || "",
      fields.fullAddress || "",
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
  const businessCode = await allocateBusinessCode(
    connection,
    userId,
    "customer",
  );
  await connection.execute(
    "UPDATE customers SET customer_id = ?, business_code = ? WHERE id = ? AND user_id = ?",
    [generatedCustomerId, businessCode, result.insertId, userId],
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

async function updateCustomerFromQuotation(connection, userId, customer, fields) {
  await connection.execute(
    `UPDATE customers
     SET customer_name = ?,
         email = COALESCE(NULLIF(?, ''), email),
         gst_number = COALESCE(NULLIF(?, ''), gst_number),
         full_address = COALESCE(NULLIF(?, ''), full_address),
         updated_at = CURRENT_TIMESTAMP(3)
     WHERE customer_id = ? AND user_id = ?`,
    [
      fields.customerName,
      fields.customerEmail,
      fields.customerGstNo,
      fields.customerAddress,
      customer.customerId,
      userId,
    ],
  );
}

export async function upsertCustomerFromQuotationWithinTransaction(
  connection,
  userId,
  fields,
) {
  const enteredMobile = fields.customerMobile.trim();
  const mobileNumber =
    /^0\d{10}$/.test(enteredMobile) ? enteredMobile.slice(1) : enteredMobile;
  if (!/^\d{10}$/.test(mobileNumber)) return "skipped_invalid_mobile";

  const customer = await findCustomerByMobile(
    userId,
    mobileNumber,
    connection,
    true,
  );
  if (customer) {
    await updateCustomerFromQuotation(connection, userId, customer, fields);
    return "updated";
  }

  try {
    await createCustomerWithinTransaction(connection, userId, {
      customerName: fields.customerName,
      mobileNumber,
      alternateMobileNumber: "",
      email: fields.customerEmail || null,
      gstNumber: fields.customerGstNo,
      fullAddress: fields.customerAddress,
      doorNumber: "",
      streetName: "",
      areaLocality: "",
      city: "",
      district: "",
      state: "Tamil Nadu",
      country: "India",
      notes: "",
      status: "Active",
    });
    return "created";
  } catch (error) {
    if (error.code !== "ER_DUP_ENTRY") throw error;

    const duplicateCustomer = await findCustomerByMobile(
      userId,
      mobileNumber,
      connection,
      true,
    );
    if (!duplicateCustomer) throw error;
    await updateCustomerFromQuotation(connection, userId, duplicateCustomer, fields);
    return "updated";
  }
}

export async function updateCustomer(userId, customerId, fields) {
  await database.execute(
    `UPDATE customers
     SET customer_name = ?, mobile_number = ?, alternate_mobile_number = ?, email = ?,
         gst_number = ?, full_address = ?, door_number = ?, street_name = ?,
         area_locality = ?, city = ?, district = ?, state = ?, country = ?,
         notes = ?, status = ?,
         updated_at = CURRENT_TIMESTAMP(3)
     WHERE customer_id = ? AND user_id = ?`,
    [
      fields.customerName,
      fields.mobileNumber,
      fields.alternateMobileNumber,
      fields.email,
      fields.gstNumber,
      fields.fullAddress,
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
