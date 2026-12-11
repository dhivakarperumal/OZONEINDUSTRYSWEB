import { rateLimit } from "express-rate-limit";
import { Router } from "express";
import {
  changePassword,
  getMe,
  login,
  patchMe,
  register,
} from "../controllers/userController.js";
import { requireAuth } from "../modules/authMiddleware.js";

const router = Router();
const authenticationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
});

router.post("/register", authenticationLimiter, register);
router.post("/login", authenticationLimiter, login);
router.get("/me", requireAuth, getMe);
router.patch("/me", requireAuth, patchMe);
router.patch("/me/password", requireAuth, changePassword);

export default router;
