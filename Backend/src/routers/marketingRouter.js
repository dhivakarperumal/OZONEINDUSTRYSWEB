import { Router } from "express";
import {
  createBanner,
  createVideo,
  deleteBanner,
  deleteVideo,
  listManagedBanners,
  listManagedVideos,
  listPublicBanners,
  listPublicVideos,
  updateBanner,
  updateVideo,
  uploadBannerImage,
  uploadVideoFile,
  uploadVideoThumbnail,
} from "../controllers/marketingController.js";
import {
  bannerImageUpload,
  videoFileUpload,
  videoThumbnailUpload,
} from "../middleware/marketingUpload.js";
import { requireAdmin, requireAuth } from "../modules/authMiddleware.js";

export const bannersRouter = Router();
bannersRouter.get("/manage", requireAuth, requireAdmin, listManagedBanners);
bannersRouter.get("/", listPublicBanners);
bannersRouter.use(requireAuth, requireAdmin);
bannersRouter.post("/upload", bannerImageUpload, uploadBannerImage);
bannersRouter.post("/", createBanner);
bannersRouter.put("/:id", updateBanner);
bannersRouter.delete("/:id", deleteBanner);

export const videosRouter = Router();
videosRouter.get("/", listPublicVideos);
videosRouter.get("/manage", requireAuth, requireAdmin, listManagedVideos);
videosRouter.use(requireAuth, requireAdmin);
videosRouter.post("/upload", videoFileUpload, uploadVideoFile);
videosRouter.post("/upload-thumbnail", videoThumbnailUpload, uploadVideoThumbnail);
videosRouter.post("/", createVideo);
videosRouter.put("/:id", updateVideo);
videosRouter.delete("/:id", deleteVideo);
