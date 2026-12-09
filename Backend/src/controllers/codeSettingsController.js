import {
  getCodeSettings,
  saveCodeSettings,
} from "../modules/codeSettingsModule.js";
import { validateCodeSettings } from "../modules/codeSettingsValidation.js";

export async function getCodeSettingsHandler(request, response) {
  const settings = await getCodeSettings(request.auth.userId);
  return response.json(settings);
}

export async function saveCodeSettingsHandler(request, response) {
  const validation = validateCodeSettings(request.body);
  if (validation.error) {
    return response.status(400).json({ message: validation.error });
  }
  const settings = await saveCodeSettings(request.auth.userId, validation.settings);
  return response.json(settings);
}
