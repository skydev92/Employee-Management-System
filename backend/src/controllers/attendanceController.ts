import type { Request, Response } from "express";
import { z } from "zod";
import mongoose from "mongoose";
import { Attendance } from "../models/Attendance.js";
import { Leave } from "../models/Leave.js";
import { Employee } from "../models/Employee.js";
import { canReadEmployee } from "../services/employeeService.js";
import type { Authed } from "../services/employeeService.js";
import { can, roleIn } from "../permissions.js";
import { singleParam } from "../utils/query-param.js";

function auth(req: Request): Authed {
  const u = req.user!;
  return { sub: u.sub, role: u.role, employeeId: u.employeeId };
}

function ymd(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

async function hasApprovedLeaveOnDay(employeeId: string, day: string): Promise<boolean> {
  const [y, mo, da] = day.split("-").map(Number);
  const start = new Date(Date.UTC(y, mo - 1, da));
  const end = new Date(Date.UTC(y, mo - 1, da, 23, 59, 59));
  const n = await Leave.countDocuments({
    employeeId: new mongoose.Types.ObjectId(employeeId),
    status: "approved",
    from: { $lte: end },
    to: { $gte: start },
  });
  return n > 0;
}

export async function checkIn(req: Request, res: Response): Promise<void> {
  const u = req.user!;
  if (!u.employeeId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const day = ymd(new Date());
  if (await hasApprovedLeaveOnDay(u.employeeId, day)) {
    const doc = await Attendance.findOneAndUpdate(
      { employeeId: u.employeeId, date: day },
      { $set: { status: "leave", checkIn: null, checkOut: null } },
      { upsert: true, new: true },
    );
    res.json({ attendance: doc, message: "Leave day — no check-in required" });
    return;
  }
  const existing = await Attendance.findOne({ employeeId: u.employeeId, date: day });
  if (existing?.checkIn) {
    res.status(409).json({ error: "Already checked in" });
    return;
  }
  const now = new Date();
  const doc = await Attendance.findOneAndUpdate(
    { employeeId: u.employeeId, date: day },
    {
      $set: { checkIn: now, status: "present" },
      $setOnInsert: { employeeId: u.employeeId, date: day },
    },
    { upsert: true, new: true },
  );
  res.json({ attendance: doc });
}

export async function checkOut(req: Request, res: Response): Promise<void> {
  const u = req.user!;
  if (!u.employeeId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const day = ymd(new Date());
  const doc = await Attendance.findOne({ employeeId: u.employeeId, date: day });
  if (!doc?.checkIn) {
    res.status(400).json({ error: "Check in first" });
    return;
  }
  if (doc.checkOut) {
    res.status(409).json({ error: "Already checked out" });
    return;
  }
  doc.checkOut = new Date();
  const hours =
    (doc.checkOut.getTime() - doc.checkIn.getTime()) / 36e5;
  doc.status = hours < 4 ? "half-day" : "present";
  await doc.save();
  res.json({ attendance: doc });
}

export async function myMonth(req: Request, res: Response): Promise<void> {
  const u = req.user!;
  if (!u.employeeId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const month = singleParam(req.query.month, "").trim();
  if (!/^\d{4}-\d{2}$/.test(month)) {
    res.status(400).json({ error: "month must be YYYY-MM" });
    return;
  }
  const items = await Attendance.find({
    employeeId: u.employeeId,
    date: new RegExp(`^${month}-`),
  })
    .sort({ date: 1 })
    .lean();
  res.json({ items });
}

export async function teamSummary(req: Request, res: Response): Promise<void> {
  const u = req.user!;
  if (!roleIn(can.employee.readAny, u.role) && u.role !== "MANAGER") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const month = singleParam(req.query.month, "").trim();
  if (!/^\d{4}-\d{2}$/.test(month)) {
    res.status(400).json({ error: "month must be YYYY-MM" });
    return;
  }
  let employeeIds: mongoose.Types.ObjectId[] = [];
  if (u.role === "MANAGER" && u.employeeId) {
    const team = await Employee.find({ managerId: u.employeeId }).distinct("_id");
    employeeIds = team as mongoose.Types.ObjectId[];
  } else {
    const all = await Employee.find({ status: { $ne: "terminated" } }).distinct("_id");
    employeeIds = all as mongoose.Types.ObjectId[];
  }
  const items = await Attendance.find({
    employeeId: { $in: employeeIds },
    date: new RegExp(`^${month}-`),
  })
    .sort({ date: 1 })
    .lean();
  res.json({ items });
}

export async function requestRegularization(req: Request, res: Response): Promise<void> {
  const u = req.user!;
  if (!u.employeeId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const schema = z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), reason: z.string().min(1) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const doc = await Attendance.findOneAndUpdate(
    { employeeId: u.employeeId, date: parsed.data.date },
    {
      $set: {
        regularization: {
          requestedAt: new Date(),
          reason: parsed.data.reason,
          status: "pending",
        },
      },
      $setOnInsert: {
        employeeId: u.employeeId,
        date: parsed.data.date,
        status: "absent",
      },
    },
    { upsert: true, new: true },
  );
  res.json({ attendance: doc });
}

export async function decideRegularization(req: Request, res: Response): Promise<void> {
  const u = req.user!;
  if (!roleIn(can.employee.updateAny, u.role)) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const id = singleParam(req.params.id);
  const schema = z.object({ action: z.enum(["approve", "reject"]) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const doc = await Attendance.findById(id);
  if (!doc?.regularization) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const empId = String(doc.employeeId);
  if (!(await canReadEmployee(auth(req), empId))) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  doc.regularization.status = parsed.data.action === "approve" ? "approved" : "rejected";
  doc.regularization.decidedBy = new mongoose.Types.ObjectId(u.sub);
  if (parsed.data.action === "approve") doc.status = "present";
  await doc.save();
  res.json({ attendance: doc });
}

export async function todayStatus(req: Request, res: Response): Promise<void> {
  const u = req.user!;
  if (!u.employeeId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const day = ymd(new Date());
  let doc = await Attendance.findOne({ employeeId: u.employeeId, date: day }).lean();
  if (!doc && (await hasApprovedLeaveOnDay(u.employeeId, day))) {
    const created = await Attendance.findOneAndUpdate(
      { employeeId: u.employeeId, date: day },
      { $set: { status: "leave" }, $setOnInsert: { employeeId: u.employeeId, date: day } },
      { upsert: true, new: true },
    ).lean();
    doc = created;
  }
  res.json({ attendance: doc, date: day });
}
