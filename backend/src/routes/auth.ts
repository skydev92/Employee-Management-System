import { Router } from "express";
import {
  login,
  logout,
  me,
  refresh,
  register,
} from "../controllers/authController.js";
import { requireAuth } from "../middleware/auth.js";
import { requireRole } from "../middleware/rbac.js";

const r = Router();

r.post("/login", login);
r.post("/refresh", refresh);
r.post("/logout", logout);
r.get("/me", requireAuth, me);
r.post("/register", requireAuth, requireRole("ADMIN"), register);

export const authRouter = r;
