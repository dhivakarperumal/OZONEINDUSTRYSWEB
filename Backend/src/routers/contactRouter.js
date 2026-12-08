import { rateLimit } from "express-rate-limit";
import { Router } from "express";
import { submitContactInquiry } from "../controllers/contactController.js";

const router = Router();
const contactSubmissionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
});

router.post("/", contactSubmissionLimiter, submitContactInquiry);

export default router;
