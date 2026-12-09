import { database } from "../config/database.js";
import { getCodeSettingsForUser } from "./businessCodeModule.js";

export async function getCodeSettings(userId) {
  return getCodeSettingsForUser(database, userId);
}

export async function saveCodeSettings(userId, settings) {
  await database.execute(
    `INSERT INTO code_settings (user_id, settings_data)
     VALUES (?, ?)
     ON DUPLICATE KEY UPDATE
       settings_data = VALUES(settings_data),
       updated_at = CURRENT_TIMESTAMP(3)`,
    [userId, JSON.stringify(settings)],
  );
  return settings;
}
