import { Router } from "express";
import {
  createSavedQuotationHandler,
  deleteSavedQuotationHandler,
  getSavedQuotationHandler,
  listSavedQuotationsHandler,
} from "../controllers/quotationController.js";
import { requireAdmin, requireAuth } from "../modules/authMiddleware.js";

const router = Router();
router.use(requireAuth, requireAdmin);

router.get("/", listSavedQuotationsHandler);
router.post("/", createSavedQuotationHandler);
router.get("/:id", getSavedQuotationHandler);
router.delete("/:id", deleteSavedQuotationHandler);

export default router;
