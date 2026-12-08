import { Router } from "express";
import {
  copyLegacyQuotationsHandler,
  createSavedQuotationHandler,
  deleteSavedQuotationHandler,
  getSavedQuotationHandler,
  listSavedQuotationsHandler,
  updateSavedQuotationStatusHandler,
} from "../controllers/quotationController.js";
import { requireAdmin, requireAuth } from "../modules/authMiddleware.js";
import { quotationImageUpload } from "../middleware/marketingUpload.js";
import { uploadQuotationImageHandler } from "../controllers/quotationController.js";

const router = Router();
router.use(requireAuth, requireAdmin);

router.get("/", listSavedQuotationsHandler);
router.post("/copy-from-legacy", copyLegacyQuotationsHandler);
router.post("/upload-image", quotationImageUpload, uploadQuotationImageHandler);
router.post("/", createSavedQuotationHandler);
router.patch("/:id/status", updateSavedQuotationStatusHandler);
router.get("/:id", getSavedQuotationHandler);
router.delete("/:id", deleteSavedQuotationHandler);

export default router;
