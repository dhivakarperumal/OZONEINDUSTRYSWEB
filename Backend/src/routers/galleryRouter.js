import { Router } from "express";
import {
  createGallery,
  deleteGallery,
  getGallery,
  listGallery,
  updateGallery,
} from "../controllers/galleryController.js";
import { requireAdmin, requireAuth } from "../modules/authMiddleware.js";
import { galleryUpload } from "../middleware/galleryUpload.js";

const router = Router();
router.use(requireAuth, requireAdmin);

router.get("/", listGallery);
router.post("/", galleryUpload, createGallery);
router.get("/:id", getGallery);
router.put("/:id", galleryUpload, updateGallery);
router.delete("/:id", deleteGallery);

export default router;
