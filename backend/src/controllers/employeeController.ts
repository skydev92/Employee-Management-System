import type { Request, Response } from "express";
import { z } from "zod";
import mongoose from "mongoose";
import { Employee } from "../models/Employee.js";
import { User } from "../models/User.js";
import { can, roleIn } from "../permissions.js";
import {
  canReadEmployee,
  listFilter,
  pickEmployeePatch,
  type Authed,
} from "../services/employeeService.js";
import { assignOnboardingForEmployee } from "../services/onboardingService.js";
import { AuditLog } from "../models/AuditLog.js";
import { singleParam } from "../utils/query-param.js";

const createSchema = z.object({
  employeeCode: z.string().min(1),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  designation: z.string().optional(),
  department: z.string().optional(),
  managerId: z.string().optional().nullable(),
  dateOfJoining: z.coerce.date(),
  status: z.enum(["active", "onboarding", "terminated"]).optional(),
  contact: z.object({ phone: z.string().optional(), emergencyContact: z.string().optional() }).optional(),
  address: z
    .object({
      line1: z.string().optional(),
      city: z.string().optional(),
      state: z.string().optional(),
      zip: z.string().optional(),
      country: z.string().optional(),
    })
    .optional(),
});

function auth(req: Request): Authed {
  const u = req.user!;
  return { sub: u.sub, role: u.role, employeeId: u.employeeId };
}

export async function listEmployees(req: Request, res: Response): Promise<void> {
  const u = req.user!;
  if (!roleIn(can.employee.readAny, u.role) && u.role !== "EMPLOYEE") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const page = Math.max(1, Number(singleParam(req.query.page, "1")));
  const limit = Math.min(100, Math.max(1, Number(singleParam(req.query.limit, "20"))));
  const q = singleParam(req.query.q, "").trim();
  const includeTerminated = singleParam(req.query.includeTerminated) === "true" && u.role === "ADMIN";
  const base = listFilter(auth(req));
  const parts: Record<string, unknown>[] = [];
  if (Object.keys(base).length > 0) parts.push(base);
  if (!includeTerminated) parts.push({ status: { $ne: "terminated" } });
  if (q) {
    parts.push({
      $or: [
        { firstName: new RegExp(q, "i") },
        { lastName: new RegExp(q, "i") },
        { employeeCode: new RegExp(q, "i") },
        { department: new RegExp(q, "i") },
      ],
    });
  }
  const filter: Record<string, unknown> =
    parts.length === 0 ? {} : parts.length === 1 ? parts[0]! : { $and: parts };
  const [items, total] = await Promise.all([
    Employee.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Employee.countDocuments(filter),
  ]);
  res.json({ items, total, page, limit });
}

export async function getEmployee(req: Request, res: Response): Promise<void> {
  const id = singleParam(req.params.id);
  if (!(await canReadEmployee(auth(req), id))) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const emp = await Employee.findById(id).lean();
  if (!emp) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const user = await User.findOne({ employeeId: emp._id }).lean();
  res.json({ employee: emp, user: user ? { email: user.email, role: user.role, id: String(user._id) } : null });
}

export async function createEmployee(req: Request, res: Response): Promise<void> {
  const u = req.user!;
  if (!roleIn(can.employee.create, u.role)) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const data = parsed.data;
  try {
    const emp = await Employee.create({
      ...data,
      managerId: data.managerId ? new mongoose.Types.ObjectId(data.managerId) : null,
    });
    if (data.status === "onboarding") {
      await assignOnboardingForEmployee(emp._id);
    }
    await AuditLog.create({
      actorId: new mongoose.Types.ObjectId(u.sub),
      action: "employee.create",
      targetType: "Employee",
      targetId: String(emp._id),
      after: emp.toObject(),
    });
    res.status(201).json({ employee: emp.toObject() });
  } catch (e: unknown) {
    if (e && typeof e === "object" && "code" in e && (e as { code?: number }).code === 11000) {
      res.status(409).json({ error: "Duplicate employee code" });
      return;
    }
    throw e;
  }
}

export async function updateEmployee(req: Request, res: Response): Promise<void> {
  const u = req.user!;
  const id = singleParam(req.params.id);
  if (!(await canReadEmployee(auth(req), id))) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  if (u.role === "MANAGER") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  if (u.role === "EMPLOYEE") {
    if (u.employeeId !== id) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
  } else if (!roleIn(can.employee.updateAny, u.role)) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const before = await Employee.findById(id).lean();
  if (!before) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const patch = pickEmployeePatch(auth(req), req.body as Record<string, unknown>);
  if (Object.keys(patch).length === 0) {
    res.status(400).json({ error: "No valid fields" });
    return;
  }
  const $set: Record<string, unknown> = { ...patch };
  if (typeof $set.managerId === "string") {
    $set.managerId = new mongoose.Types.ObjectId($set.managerId);
  }
  const emp = await Employee.findByIdAndUpdate(id, { $set }, { new: true }).lean();
  await AuditLog.create({
    actorId: new mongoose.Types.ObjectId(u.sub),
    action: "employee.update",
    targetType: "Employee",
    targetId: id,
    before,
    after: emp,
  });
  res.json({ employee: emp });
}

export async function deleteEmployee(req: Request, res: Response): Promise<void> {
  const u = req.user!;
  if (!roleIn(can.employee.delete, u.role)) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const id = singleParam(req.params.id);
  const before = await Employee.findById(id).lean();
  if (!before) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const emp = await Employee.findByIdAndUpdate(
    id,
    { $set: { status: "terminated" } },
    { new: true },
  ).lean();
  await AuditLog.create({
    actorId: new mongoose.Types.ObjectId(u.sub),
    action: "employee.soft_delete",
    targetType: "Employee",
    targetId: id,
    before,
    after: emp,
  });
  res.json({ employee: emp });
}
