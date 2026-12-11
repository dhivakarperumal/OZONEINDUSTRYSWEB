import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import { authConfig } from "../config/auth.js";
import { database } from "../config/database.js";

const safeUserFields =
  "id, user_id, username, name, email, phone, role, status, created_at, updated_at, address, profile_image";

export class UserConflictError extends Error {}

function createAccessToken(user) {
  return jwt.sign(
    { role: user.role },
    authConfig.jwtSecret,
    {
      algorithm: "HS256",
      expiresIn: authConfig.jwtExpiresIn,
      subject: String(user.user_id),
    },
  );
}

async function getActiveUserById(userId) {
  const [rows] = await database.execute(
    `SELECT ${safeUserFields} FROM users WHERE user_id = ? AND status = 'Active' LIMIT 1`,
    [userId],
  );
  return rows[0] || null;
}

export async function registerUser({ username, name, email, phone, password }) {
  const [existingUsers] = await database.execute(
    "SELECT user_id FROM users WHERE username = ? OR (? IS NOT NULL AND email = ?) LIMIT 1",
    [username, email, email],
  );

  if (existingUsers.length > 0) {
    throw new UserConflictError("Username or email is already in use.");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const userId = randomUUID();

  try {
    await database.execute(
      "INSERT INTO users (user_id, username, name, email, phone, password_hash) VALUES (?, ?, ?, ?, ?, ?)",
      [userId, username, name, email, phone, passwordHash],
    );
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      throw new UserConflictError("Username or email is already in use.");
    }
    throw error;
  }

  const user = await getActiveUserById(userId);
  return { token: createAccessToken(user), user };
}

export async function loginUser(identifier, password) {
  const [rows] = await database.execute(
    `SELECT ${safeUserFields}, password_hash FROM users WHERE username = ? OR email = ? LIMIT 1`,
    [identifier, identifier],
  );
  const user = rows[0];

  if (
    !user ||
    user.status !== "Active" ||
    !(await bcrypt.compare(password, user.password_hash))
  ) {
    return null;
  }

  const { password_hash: _passwordHash, ...safeUser } = user;
  return { token: createAccessToken(user), user: safeUser };
}

export async function getCurrentUser(userId) {
  return getActiveUserById(userId);
}

export async function listCustomerUsers() {
  const [rows] = await database.execute(
    `SELECT id, username, name, email, phone, status, created_at AS createdAt
     FROM users
     WHERE LOWER(role) <> 'admin'
     ORDER BY created_at DESC, id DESC`,
  );
  return rows;
}

export async function updateCurrentUser(userId, fields) {
  if (Object.hasOwn(fields, "email") && fields.email !== null) {
    const [existingUsers] = await database.execute(
      "SELECT user_id FROM users WHERE email = ? AND user_id <> ? LIMIT 1",
      [fields.email, userId],
    );
    if (existingUsers.length > 0) {
      throw new UserConflictError("Email address is already in use.");
    }
  }

  const updates = Object.entries(fields);
  const assignments = updates.map(([field]) => `${field} = ?`).join(", ");
  const values = updates.map(([, value]) => value);

  try {
    await database.execute(
      `UPDATE users SET ${assignments} WHERE user_id = ? AND status = 'Active'`,
      [...values, userId],
    );
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      throw new UserConflictError("Email address is already in use.");
    }
    throw error;
  }

  return getActiveUserById(userId);
}

export async function changeCurrentUserPassword(userId, currentPassword, newPassword) {
  const [rows] = await database.execute(
    "SELECT password_hash FROM users WHERE user_id = ? AND status = 'Active' LIMIT 1",
    [userId],
  );
  const user = rows[0];

  if (!user || !(await bcrypt.compare(currentPassword, user.password_hash))) {
    return false;
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  const [result] = await database.execute(
    "UPDATE users SET password_hash = ? WHERE user_id = ? AND status = 'Active'",
    [passwordHash, userId],
  );
  return result.affectedRows > 0;
}
