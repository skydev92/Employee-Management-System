import type { Request, Response } from "express";
import { z } from "zod";
import mongoose from "mongoose";
import { Leave } from "../models/Leave.js";
import { LeaveBalance } from "../models/LeaveBalance.js";
import { Employee } from "../models/Employee.js";
import { can, roleIn } from "../permissions.js";
import { businessDaysInclusive } from "../services/leaveService.js";
import { AuditLog } from "../models/AuditLog.js";
import { singleParam } from "../utils/query-param.js";

const applySchema = z.object({
  type: z.enum(["CL", "SL", "PL"]),
  from: z.coerce.date(),
  to: z.coerce.date(),
  reason: z.string().optional(),
});

async function pendingOverlapping(employeeId: string, from: Date, to: Date): Promise<boolean> {
  const n = await Leave.countDocuments({
    employeeId: new mongoose.Types.ObjectId(employeeId),
    status: "pending",
    from: { $lte: to },
    to: { $gte: from },
  });
  return n > 0;
}

export async function applyLeave(req: Request, res: Response): Promise<void> {
  const u = req.user!;
  if (!roleIn(can.leave.applySelf, u.role) || !u.employeeId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const parsed = applySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const { type, from, to, reason } = parsed.data;
  if (to < from) {
    res.status(400).json({ error: "Invalid date range" });
    return;
  }
  const days = businessDaysInclusive(from, to);
  if (days <= 0) {
    res.status(400).json({ error: "No business days in range" });
    return;
  }
  if (await pendingOverlapping(u.employeeId, from, to)) {
    res.status(409).json({ error: "Overlapping pending leave" });
    return;
  }
  const year = from.getUTCFullYear();
  const bal = await LeaveBalance.findOne({ employeeId: u.employeeId, year });
  const key = type as "CL" | "SL" | "PL";
  if (!bal || (bal.balances[key] ?? 0) < days) {
    res.status(400).json({ error: "Insufficient balance" });
    return;
  }
  const leave = await Leave.create({
    employeeId: u.employeeId,
    type,
    from,
    to,
    days,
    reason: reason ?? "",
    status: "pending",
  });
  res.status(201).json({ leave });
}

export async function myLeaves(req: Request, res: Response): Promise<void> {
  const u = req.user!;
  if (!u.employeeId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const items = await Leave.find({ employeeId: u.employeeId }).sort({ createdAt: -1 }).lean();
  res.json({ items });
}

export async function pendingApprovals(req: Request, res: Response): Promise<void> {
  const u = req.user!;
  if (!roleIn(can.leave.approve, u.role) || !u.employeeId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  let filter: Record<string, unknown> = { status: "pending" };
  if (u.role === "MANAGER") {
    const team = await Employee.find({ managerId: u.employeeId }).distinct("_id");
    filter = { ...filter, employeeId: { $in: team } };
  }
  const items = await Leave.find(filter).sort({ createdAt: -1 }).populate("employeeId").lean();
  res.json({ items });
}

export async function decideLeave(req: Request, res: Response): Promise<void> {
  const u = req.user!;
  if (!roleIn(can.leave.approve, u.role) || !u.employeeId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const id = singleParam(req.params.id);
  const schema = z.object({
    action: z.enum(["approve", "reject"]),
    note: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const leave = await Leave.findById(id);
  if (!leave || leave.status !== "pending") {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const empId = String(leave.employeeId);
  if (u.role === "MANAGER") {
    const emp = await Employee.findById(empId).lean();
    if (!emp || String(emp.managerId ?? "") !== u.employeeId) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
  }
  if (parsed.data.action === "reject") {
    leave.status = "rejected";
    leave.decidedBy = new mongoose.Types.ObjectId(u.sub);
    leave.decisionNote = parsed.data.note ?? "";
    await leave.save();
    await AuditLog.create({
      actorId: new mongoose.Types.ObjectId(u.sub),
      action: "leave.reject",
      targetType: "Leave",
      targetId: String(leave._id),
      after: leave.toObject(),
    });
    res.json({ leave });
    return;
  }
  const year = leave.from.getUTCFullYear();
  const bal = await LeaveBalance.findOne({ employeeId: leave.employeeId, year });
  const key = leave.type as "CL" | "SL" | "PL";
  if (!bal || (bal.balances[key] ?? 0) < leave.days) {
    res.status(400).json({ error: "Insufficient balance" });
    return;
  }
  bal.balances[key] = (bal.balances[key] ?? 0) - leave.days;
  await bal.save();
  leave.status = "approved";
  leave.decidedBy = new mongoose.Types.ObjectId(u.sub);
  leave.decisionNote = parsed.data.note ?? "";
  await leave.save();
  await AuditLog.create({
    actorId: new mongoose.Types.ObjectId(u.sub),
    action: "leave.approve",
    targetType: "Leave",
    targetId: String(leave._id),
    after: leave.toObject(),
  });
  res.json({ leave });
}

export async function cancelLeave(req: Request, res: Response): Promise<void> {
  const u = req.user!;
  const id = singleParam(req.params.id);
  const leave = await Leave.findById(id);
  if (!leave) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  if (String(leave.employeeId) !== u.employeeId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  if (leave.status !== "pending") {
    res.status(400).json({ error: "Cannot cancel" });
    return;
  }
  leave.status = "cancelled";
  await leave.save();
  res.json({ leave });
}

export async function getBalance(req: Request, res: Response): Promise<void> {
  const u = req.user!;
  if (!u.employeeId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const year = Number(singleParam(req.query.year, String(new Date().getUTCFullYear())));
  const bal = await LeaveBalance.findOne({ employeeId: u.employeeId, year }).lean();
  res.json({ balance: bal ?? { year, balances: { CL: 0, SL: 0, PL: 0 } } });
}
