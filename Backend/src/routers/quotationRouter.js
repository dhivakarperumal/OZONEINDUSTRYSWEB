import { Router } from "express";
import {
  createQuotationHandler,
  deleteQuotationHandler,
  getQuotationHandler,
  listQuotationsHandler,
  updateQuotationHandler,
} from "../controllers/quotationController.js";
import { requireAdmin, requireAuth } from "../modules/authMiddleware.js";

const router = Router();
router.use(requireAuth, requireAdmin);

router.get("/", listQuotationsHandler);
router.post("/", createQuotationHandler);
router.get("/:id", getQuotationHandler);
router.put("/:id", updateQuotationHandler);
router.delete("/:id", deleteQuotationHandler);

export default router;
