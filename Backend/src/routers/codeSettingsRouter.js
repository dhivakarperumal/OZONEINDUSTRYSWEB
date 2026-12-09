import { Router } from "express";
import {
  getCodeSettingsHandler,
  saveCodeSettingsHandler,
} from "../controllers/codeSettingsController.js";
import { requireAdmin, requireAuth } from "../modules/authMiddleware.js";

const router = Router();
router.use(requireAuth, requireAdmin);

router.get("/", getCodeSettingsHandler);
router.put("/", saveCodeSettingsHandler);

export default router;
