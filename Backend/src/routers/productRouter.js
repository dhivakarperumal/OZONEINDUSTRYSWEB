import { Router } from "express";
import {
  createProduct,
  deleteProduct,
  getProduct,
  listProducts,
  updateProduct,
} from "../controllers/productController.js";
import { productUpload } from "../middleware/productUpload.js";
import { requireAdmin, requireAuth } from "../modules/authMiddleware.js";

const router = Router();
router.use(requireAuth, requireAdmin);

router.get("/", listProducts);
router.post("/", productUpload, createProduct);
router.get("/:id", getProduct);
router.put("/:id", productUpload, updateProduct);
router.delete("/:id", deleteProduct);

export default router;
