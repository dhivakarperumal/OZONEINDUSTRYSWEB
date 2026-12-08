import { database } from "../config/database.js";
import {
  createCustomerWithinTransaction,
  findCustomerByMobile,
} from "./customerModule.js";

export async function createContactInquiry(fields) {
  const connection = await database.getConnection();
  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;

    let customerStatus = "skipped_invalid_mobile";
    if (/^\d{10}$/.test(fields.phone)) {
      const [admins] = await connection.execute(
        `SELECT user_id
         FROM users
         WHERE LOWER(role) = 'admin' AND status = 'Active'
         LIMIT 2`,
      );

      if (admins.length !== 1) {
        customerStatus = "owner_not_configured";
      } else {
        const ownerId = admins[0].user_id;
        const existingCustomer = await findCustomerByMobile(
          ownerId,
          fields.phone,
          connection,
        );

        if (existingCustomer) {
          customerStatus = "already_exists";
        } else {
          try {
            await createCustomerWithinTransaction(connection, ownerId, {
              customerName: fields.name,
              mobileNumber: fields.phone,
              alternateMobileNumber: "",
              email: fields.email,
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
            customerStatus = "created";
          } catch (error) {
            if (error.code !== "ER_DUP_ENTRY") throw error;
            const duplicateCustomer = await findCustomerByMobile(
              ownerId,
              fields.phone,
              connection,
              true,
            );
            if (!duplicateCustomer) throw error;
            customerStatus = "already_exists";
          }
        }
      }
    }

    const [result] = await connection.execute(
      `INSERT INTO contact_inquiries (name, email, phone, subject, message)
       VALUES (?, ?, ?, ?, ?)`,
      [fields.name, fields.email, fields.phone, fields.subject, fields.message],
    );

    await connection.commit();
    transactionStarted = false;
    return { id: result.insertId, customerStatus };
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function listContactInquiries() {
  const [rows] = await database.execute(
    `SELECT id, name, email, phone, subject, message, status, created_at AS createdAt
     FROM contact_inquiries
     ORDER BY created_at DESC, id DESC`,
  );
  return rows;
}
