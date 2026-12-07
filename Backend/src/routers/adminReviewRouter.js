import { Router } from "express";
import {
  createAdminReview,
  deleteAdminReview,
  getAdminReviewHandler,
  listAdminReviewProductsHandler,
  listAdminReviewsHandler,
  updateAdminReview,
} from "../controllers/reviewController.js";
import { reviewUpload } from "../middleware/reviewUpload.js";
import { requireAdmin, requireAuth } from "../modules/authMiddleware.js";

const router = Router();
router.use(requireAuth, requireAdmin);

router.get("/", listAdminReviewsHandler);
router.get("/products", listAdminReviewProductsHandler);
router.post("/", reviewUpload, createAdminReview);
router.get("/:id", getAdminReviewHandler);
router.put("/:id", reviewUpload, updateAdminReview);
router.patch("/:id", reviewUpload, updateAdminReview);
router.delete("/:id", deleteAdminReview);

export default router;
