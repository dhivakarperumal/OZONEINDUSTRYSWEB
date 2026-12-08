import { Router } from "express";
import { getContactInquiries } from "../controllers/contactController.js";
import { requireAdmin, requireAuth } from "../modules/authMiddleware.js";

const router = Router();
router.use(requireAuth, requireAdmin);

router.get("/", getContactInquiries);

export default router;
