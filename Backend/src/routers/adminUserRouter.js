import { Router } from "express";
import { listCustomerUsersHandler } from "../controllers/userController.js";
import { requireAdmin, requireAuth } from "../modules/authMiddleware.js";

const router = Router();
router.use(requireAuth, requireAdmin);

router.get("/", listCustomerUsersHandler);

export default router;
