import jwt from "jsonwebtoken";
import { authConfig } from "../config/auth.js";
import { database } from "../config/database.js";

export function requireAuth(request, response, next) {
  const authorization = request.get("authorization") || "";
  const match = authorization.match(/^Bearer\s+(\S+)$/i);

  if (!match) {
    return response.status(401).json({ message: "Authentication required." });
  }

  try {
    const payload = jwt.verify(match[1], authConfig.jwtSecret, {
      algorithms: ["HS256"],
    });
    const userId = payload.sub;

    if (
      typeof userId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        userId,
      )
    ) {
      return response.status(401).json({ message: "Invalid authentication token." });
    }

    request.auth = { userId, role: payload.role };
    return next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return response.status(401).json({ message: "Invalid or expired authentication token." });
    }
    return next(error);
  }
}

export async function requireAdmin(request, response, next) {
  const [rows] = await database.execute(
    "SELECT user_id FROM users WHERE user_id = ? AND LOWER(role) = 'admin' AND status = 'Active' LIMIT 1",
    [request.auth.userId],
  );

  if (rows.length === 0) {
    return response.status(403).json({ message: "Administrator access required." });
  }

  request.auth.role = "admin";
  return next();
}
