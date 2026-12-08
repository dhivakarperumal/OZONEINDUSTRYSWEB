import { Router } from "express";
import {
  createReceiptHandler,
  deleteReceiptHandler,
  listReceiptsHandler,
} from "../controllers/receiptController.js";
import { requireAdmin, requireAuth } from "../modules/authMiddleware.js";

const router = Router();
router.use(requireAuth, requireAdmin);

router.get("/", listReceiptsHandler);
router.post("/", createReceiptHandler);
router.delete("/:id", deleteReceiptHandler);

export default router;
