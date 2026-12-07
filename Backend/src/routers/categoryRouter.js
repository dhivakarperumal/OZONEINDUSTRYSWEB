import { Router } from "express";
import {
  createCategory,
  deleteCategory,
  getCategory,
  listCategories,
  updateCategory,
} from "../controllers/categoryController.js";
import { categoryUpload } from "../middleware/categoryUpload.js";
import { requireAdmin, requireAuth } from "../modules/authMiddleware.js";

const router = Router();
router.use(requireAuth, requireAdmin);

router.get("/", listCategories);
router.post("/", categoryUpload, createCategory);
router.get("/:id", getCategory);
router.put("/:id", categoryUpload, updateCategory);
router.delete("/:id", deleteCategory);

export default router;
