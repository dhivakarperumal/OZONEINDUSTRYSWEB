import {
  getCurrentUser,
  changeCurrentUserPassword,
  loginUser as authenticateUser,
  listCustomerUsers,
  registerUser as createUser,
  updateCurrentUser,
  UserConflictError,
} from "../modules/userModule.js";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const profileFields = new Set(["name", "email", "phone", "address", "profile_image"]);

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function normalizeOptionalString(value, maximumLength) {
  if (value === undefined || value === null || value === "") {
    return { value: null };
  }
  if (typeof value !== "string" || value.trim().length > maximumLength) {
    return { error: `Value must be a string of at most ${maximumLength} characters.` };
  }
  return { value: value.trim() || null };
}

function validateEmail(value) {
  const result = normalizeOptionalString(value, 254);
  if (result.error || result.value === null || emailPattern.test(result.value)) {
    return result;
  }
  return { error: "Email address is invalid." };
}

function handleConflict(error, response) {
  if (error instanceof UserConflictError) {
    response.status(409).json({ message: error.message });
    return true;
  }
  return false;
}

export async function register(request, response) {
  const body = request.body;
  if (!isObject(body)) {
    return response.status(400).json({ message: "A JSON object is required." });
  }

  const username = typeof body.username === "string" ? body.username.trim() : "";
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const password = body.password;
  const email = validateEmail(body.email);
  const phone = normalizeOptionalString(body.phone, 32);

  if (username.length < 3 || username.length > 150) {
    return response.status(400).json({ message: "Username must be 3 to 150 characters." });
  }
  if (name.length < 1 || name.length > 150) {
    return response.status(400).json({ message: "Name must be 1 to 150 characters." });
  }
  if (email.error || phone.error) {
    return response.status(400).json({ message: email.error || phone.error });
  }
  if (
    typeof password !== "string" ||
    password.length < 8 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    return response.status(400).json({ message: "Password must be 8 to 72 bytes." });
  }

  try {
    const result = await createUser({
      username,
      name,
      email: email.value,
      phone: phone.value,
      password,
    });
    return response.status(201).json(result);
  } catch (error) {
    if (handleConflict(error, response)) return;
    throw error;
  }
}

export async function login(request, response) {
  const body = request.body;
  if (!isObject(body)) {
    return response.status(400).json({ message: "A JSON object is required." });
  }

  const identifier =
    typeof body.identifier === "string"
      ? body.identifier.trim()
      : typeof body.username === "string"
        ? body.username.trim()
        : "";
  const password = body.password;

  if (!identifier || identifier.length > 254 || typeof password !== "string" || !password) {
    return response.status(400).json({ message: "Identifier and password are required." });
  }

  const session = await authenticateUser(identifier, password);
  if (!session) {
    return response.status(401).json({ message: "Invalid credentials." });
  }

  return response.json(session);
}

export async function getMe(request, response) {
  const user = await getCurrentUser(request.auth.userId);
  if (!user) {
    return response.status(401).json({ message: "Account is unavailable." });
  }
  return response.json({ user });
}

export async function listCustomerUsersHandler(_request, response) {
  const users = await listCustomerUsers();
  return response.json({ users });
}

export async function patchMe(request, response) {
  const body = request.body;
  if (!isObject(body)) {
    return response.status(400).json({ message: "A JSON object is required." });
  }

  const fields = Object.keys(body);
  if (fields.length === 0 || fields.some((field) => !profileFields.has(field))) {
    return response.status(400).json({ message: "Provide only editable profile fields." });
  }

  const updates = {};
  for (const field of fields) {
    if (field === "name") {
      if (typeof body.name !== "string" || !body.name.trim() || body.name.trim().length > 150) {
        return response.status(400).json({ message: "Name must be 1 to 150 characters." });
      }
      updates.name = body.name.trim();
    } else if (field === "email") {
      const email = validateEmail(body.email);
      if (email.error) return response.status(400).json({ message: email.error });
      updates.email = email.value;
    } else if (field === "phone") {
      const phone = normalizeOptionalString(body.phone, 32);
      if (phone.error) return response.status(400).json({ message: phone.error });
      updates.phone = phone.value;
    } else {
      const maximumLength = field === "address" ? 4000 : 2048;
      const value = normalizeOptionalString(body[field], maximumLength);
      if (value.error) return response.status(400).json({ message: value.error });
      updates[field] = value.value;
    }
  }

  try {
    const user = await updateCurrentUser(request.auth.userId, updates);
    if (!user) {
      return response.status(401).json({ message: "Account is unavailable." });
    }
    return response.json({ user });
  } catch (error) {
    if (handleConflict(error, response)) return;
    throw error;
  }
}

export async function changePassword(request, response) {
  const body = request.body;
  if (!isObject(body)) {
    return response.status(400).json({ message: "A JSON object is required." });
  }

  const { currentPassword, newPassword } = body;
  if (typeof currentPassword !== "string" || !currentPassword) {
    return response.status(400).json({ message: "Current password is required." });
  }
  if (
    typeof newPassword !== "string" ||
    newPassword.length < 8 ||
    Buffer.byteLength(newPassword, "utf8") > 72
  ) {
    return response.status(400).json({ message: "New password must be 8 to 72 bytes." });
  }

  const changed = await changeCurrentUserPassword(
    request.auth.userId,
    currentPassword,
    newPassword,
  );
  if (!changed) {
    return response.status(401).json({ message: "Current password is incorrect." });
  }

  return response.json({ message: "Password updated successfully." });
}
