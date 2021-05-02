import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  checkIn,
  checkOut,
  decideRegularization,
  myMonth,
  requestRegularization,
  teamSummary,
  todayStatus,
} from "../controllers/attendanceController.js";

const r = Router();
r.use(requireAuth);
r.get("/today", todayStatus);
r.post("/check-in", checkIn);
r.post("/check-out", checkOut);
r.get("/me", myMonth);
r.get("/summary", teamSummary);
r.post("/regularize", requestRegularization);
r.post("/:id/regularize/decide", decideRegularization);

export const attendanceRouter = r;
