import type { Request, Response } from "express";
import { z } from "zod";
import mongoose from "mongoose";
import { ReviewCycle } from "../models/ReviewCycle.js";
import { Review } from "../models/Review.js";
import { Employee } from "../models/Employee.js";
import { can, roleIn } from "../permissions.js";
import { singleParam } from "../utils/query-param.js";

export async function listCycles(req: Request, res: Response): Promise<void> {
  const items = await ReviewCycle.find({}).sort({ openFrom: -1 }).lean();
  res.json({ items });
}

export async function createCycle(req: Request, res: Response): Promise<void> {
  const u = req.user!;
  if (u.role !== "ADMIN" && u.role !== "HR") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const schema = z.object({
    name: z.string(),
    period: z.string(),
    openFrom: z.coerce.date(),
    openTo: z.coerce.date(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const c = await ReviewCycle.create({ ...parsed.data, status: "open" });
  const emps = await Employee.find({ status: { $ne: "terminated" } }).lean();
  for (const e of emps) {
    const eid = e._id as mongoose.Types.ObjectId;
    const mgrId = e.managerId
      ? new mongoose.Types.ObjectId(String(e.managerId))
      : new mongoose.Types.ObjectId(String(eid));
    await Review.findOneAndUpdate(
      { cycleId: c._id, employeeId: eid },
      {
        $setOnInsert: {
          cycleId: c._id,
          employeeId: eid,
          managerId: mgrId,
          status: "draft",
        },
      },
      { upsert: true },
    );
  }
  res.status(201).json({ cycle: c.toObject() });
}

export async function myReview(req: Request, res: Response): Promise<void> {
  const u = req.user!;
  if (!u.employeeId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const cycleId = singleParam(req.query.cycleId, "");
  if (!cycleId) {
    res.status(400).json({ error: "cycleId required" });
    return;
  }
  const rev = await Review.findOne({ cycleId, employeeId: u.employeeId }).lean();
  res.json({ review: rev });
}

export async function submitSelf(req: Request, res: Response): Promise<void> {
  const u = req.user!;
  if (!u.employeeId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const schema = z.object({
    cycleId: z.string(),
    selfRatings: z.record(z.number()).optional(),
    selfComments: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const rev = await Review.findOne({
    cycleId: parsed.data.cycleId,
    employeeId: u.employeeId,
  });
  if (!rev || rev.status !== "draft") {
    res.status(400).json({ error: "Invalid state" });
    return;
  }
  rev.selfRatings = parsed.data.selfRatings ?? {};
  rev.selfComments = parsed.data.selfComments ?? "";
  rev.status = "self_submitted";
  await rev.save();
  res.json({ review: rev.toObject() });
}

export async function teamReviews(req: Request, res: Response): Promise<void> {
  const u = req.user!;
  if (!roleIn(can.review.conductTeam, u.role) || !u.employeeId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const cycleId = singleParam(req.query.cycleId, "");
  if (!cycleId) {
    res.status(400).json({ error: "cycleId required" });
    return;
  }
  let filter: Record<string, unknown> = { cycleId, managerId: u.employeeId };
  if (u.role === "HR" || u.role === "ADMIN") {
    filter = { cycleId };
  }
  const items = await Review.find(filter).populate("employeeId").lean();
  res.json({ items });
}

export async function submitManager(req: Request, res: Response): Promise<void> {
  const u = req.user!;
  if (!roleIn(can.review.conductTeam, u.role) || !u.employeeId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const id = singleParam(req.params.id);
  const schema = z.object({
    managerRatings: z.record(z.number()).optional(),
    managerComments: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const rev = await Review.findById(id);
  if (!rev || rev.status !== "self_submitted") {
    res.status(400).json({ error: "Invalid state" });
    return;
  }
  if (u.role === "MANAGER" && String(rev.managerId) !== u.employeeId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  rev.managerRatings = parsed.data.managerRatings ?? {};
  rev.managerComments = parsed.data.managerComments ?? "";
  rev.status = "manager_submitted";
  await rev.save();
  res.json({ review: rev.toObject() });
}

export async function finalizeReview(req: Request, res: Response): Promise<void> {
  const u = req.user!;
  if (!roleIn(can.review.finalize, u.role)) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const id = singleParam(req.params.id);
  const schema = z.object({ finalRating: z.string().min(1) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const rev = await Review.findById(id);
  if (!rev || rev.status !== "manager_submitted") {
    res.status(400).json({ error: "Invalid state" });
    return;
  }
  rev.finalRating = parsed.data.finalRating;
  rev.status = "finalized";
  rev.finalizedAt = new Date();
  rev.finalizedBy = new mongoose.Types.ObjectId(u.sub);
  await rev.save();
  res.json({ review: rev.toObject() });
}
