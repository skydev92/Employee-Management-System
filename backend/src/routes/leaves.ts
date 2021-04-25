import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  applyLeave,
  cancelLeave,
  decideLeave,
  getBalance,
  myLeaves,
  pendingApprovals,
} from "../controllers/leaveController.js";

const r = Router();
r.use(requireAuth);
r.post("/", applyLeave);
r.get("/me", myLeaves);
r.get("/balance", getBalance);
r.get("/pending", pendingApprovals);
r.post("/:id/decide", decideLeave);
r.post("/:id/cancel", cancelLeave);

export const leavesRouter = r;
