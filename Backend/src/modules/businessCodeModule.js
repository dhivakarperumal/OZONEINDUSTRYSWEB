import { DEFAULT_CODE_SETTINGS } from "./codeSettingsValidation.js";

export function formatBusinessCode(settings, codeType, sequence) {
  const config = settings.codes[codeType];
  if (!config) throw new Error(`Missing code settings for ${codeType}.`);
  return [
    settings.shopPrefix,
    config.prefix,
    String(sequence).padStart(config.digits, "0"),
  ].join(settings.separator);
}

export async function getCodeSettingsForUser(connection, userId) {
  const [rows] = await connection.execute(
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

export async function allocateBusinessCode(
  connection,
  userId,
  codeType,
  suppliedSettings,
) {
  const settings =
    suppliedSettings || (await getCodeSettingsForUser(connection, userId));

  await connection.execute(
    `INSERT INTO business_code_sequences (user_id, code_type, next_value)
     VALUES (?, ?, 1)
     ON DUPLICATE KEY UPDATE next_value = business_code_sequences.next_value`,
    [userId, codeType],
  );
  const [rows] = await connection.execute(
    `SELECT next_value AS nextValue
     FROM business_code_sequences
     WHERE user_id = ? AND code_type = ?
     FOR UPDATE`,
    [userId, codeType],
  );
  const sequence = Number(rows[0]?.nextValue);
  if (!Number.isSafeInteger(sequence) || sequence < 1) {
    throw new Error(`Invalid business code sequence for ${codeType}.`);
  }
  await connection.execute(
    `UPDATE business_code_sequences
     SET next_value = ?
     WHERE user_id = ? AND code_type = ?`,
    [sequence + 1, userId, codeType],
  );
  return formatBusinessCode(settings, codeType, sequence);
}
