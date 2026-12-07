import { Router } from "express";
import { listPublicServices } from "../controllers/serviceController.js";

const router = Router();

router.get("/", listPublicServices);

export default router;
