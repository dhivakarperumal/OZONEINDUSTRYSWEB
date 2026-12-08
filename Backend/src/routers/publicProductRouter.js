import { Router } from "express";
import { listPublicProducts } from "../controllers/productController.js";

const router = Router();

router.get("/", listPublicProducts);

export default router;
