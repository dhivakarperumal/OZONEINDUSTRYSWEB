import { database } from "../config/database.js";
import {
  defaultDocumentProfile,
  parseJsonValue,
} from "./businessDocumentUtils.js";

export async function getDocumentProfile(userId) {
  const [rows] = await database.execute(
    "SELECT profile_data AS profileData FROM business_document_profiles WHERE user_id = ? LIMIT 1",
    [userId],
  );
  if (!rows[0]) return { ...defaultDocumentProfile };

  const savedProfile = parseJsonValue(rows[0].profileData, "Business profile");
  return { ...defaultDocumentProfile, ...savedProfile };
}

export async function saveDocumentProfile(userId, profile) {
  await database.execute(
    `INSERT INTO business_document_profiles (user_id, profile_data)
     VALUES (?, ?)
     ON DUPLICATE KEY UPDATE
       profile_data = VALUES(profile_data),
       updated_at = CURRENT_TIMESTAMP(3)`,
    [userId, JSON.stringify(profile)],
  );
  return profile;
}
