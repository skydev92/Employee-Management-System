import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { requireRole } from "../middleware/rbac.js";
import { listAudit } from "../controllers/auditController.js";

const r = Router();
r.use(requireAuth, requireRole("ADMIN"));
r.get("/", listAudit);

export const auditRouter = r;
