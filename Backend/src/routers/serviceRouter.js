import { Router } from "express";
import {
  createService,
  deleteService,
  getService,
  listServices,
  updateService,
} from "../controllers/serviceController.js";
import { requireAdmin, requireAuth } from "../modules/authMiddleware.js";

const router = Router();
router.use(requireAuth, requireAdmin);

router.get("/", listServices);
router.post("/", createService);
router.get("/:id", getService);
router.put("/:id", updateService);
router.delete("/:id", deleteService);

export default router;
