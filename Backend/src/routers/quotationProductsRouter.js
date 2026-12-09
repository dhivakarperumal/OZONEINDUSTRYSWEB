import { Router } from "express";
import {
  createQuotationProduct,
  deleteQuotationProduct,
  getQuotationProduct,
  listQuotationProducts,
  updateQuotationProduct,
} from "../controllers/quotationProductsController.js";
import { requireAdmin, requireAuth } from "../modules/authMiddleware.js";

const router = Router();
router.use(requireAuth, requireAdmin);

router.get("/", listQuotationProducts);
router.post("/", createQuotationProduct);
router.get("/:id", getQuotationProduct);
router.put("/:id", updateQuotationProduct);
router.delete("/:id", deleteQuotationProduct);

export default router;
