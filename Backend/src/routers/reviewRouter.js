import { rateLimit } from "express-rate-limit";
import { Router } from "express";
import {
  listPublicProducts,
  listPublicReviews,
  submitCustomerReview,
} from "../controllers/reviewController.js";
import { reviewUpload } from "../middleware/reviewUpload.js";

const router = Router();
const reviewSubmissionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
});

router.get("/", listPublicReviews);
router.get("/products", listPublicProducts);
router.post("/", reviewSubmissionLimiter, reviewUpload, submitCustomerReview);

export default router;
