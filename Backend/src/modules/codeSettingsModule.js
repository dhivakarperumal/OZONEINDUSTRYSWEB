import { database } from "../config/database.js";
import {
  DEFAULT_CODE_SETTINGS,
} from "./codeSettingsValidation.js";

export async function getCodeSettings(userId) {
  const [rows] = await database.execute(
    "SELECT settings_data AS settingsData FROM code_settings WHERE user_id = ? LIMIT 1",
    [userId],
  );
  if (!rows[0]) return structuredClone(DEFAULT_CODE_SETTINGS);

  const settings =
    typeof rows[0].settingsData === "string"
      ? JSON.parse(rows[0].settingsData)
      : rows[0].settingsData;
  return {
    ...DEFAULT_CODE_SETTINGS,
    ...settings,
    codes: {
      ...DEFAULT_CODE_SETTINGS.codes,
      ...settings.codes,
    },
  };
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
