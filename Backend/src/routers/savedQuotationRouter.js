import { Router } from "express";
import {
  copyLegacyQuotationsHandler,
  createSavedQuotationHandler,
  deleteSavedQuotationHandler,
  getSavedQuotationHandler,
  listSavedQuotationsHandler,
} from "../controllers/quotationController.js";
import { requireAdmin, requireAuth } from "../modules/authMiddleware.js";

const router = Router();
router.use(requireAuth, requireAdmin);

router.get("/", listSavedQuotationsHandler);
router.post("/copy-from-legacy", copyLegacyQuotationsHandler);
router.post("/", createSavedQuotationHandler);
router.get("/:id", getSavedQuotationHandler);
router.delete("/:id", deleteSavedQuotationHandler);

export default router;
