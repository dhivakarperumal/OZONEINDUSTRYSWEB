import { Router } from "express";
import {
  getDocumentProfileHandler,
  saveDocumentProfileHandler,
  uploadDocumentLogoHandler,
} from "../controllers/documentProfileController.js";
import { requireAdmin, requireAuth } from "../modules/authMiddleware.js";
import { documentLogoUpload } from "../middleware/marketingUpload.js";

const router = Router();
router.use(requireAuth, requireAdmin);

router.get("/", getDocumentProfileHandler);
router.put("/", saveDocumentProfileHandler);
router.post("/logo", documentLogoUpload, uploadDocumentLogoHandler);

export default router;
