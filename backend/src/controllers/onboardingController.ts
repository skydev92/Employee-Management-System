import type { Request, Response } from "express";
import { z } from "zod";
import mongoose from "mongoose";
import { OnboardingTemplate } from "../models/OnboardingTemplate.js";
import { OnboardingTask } from "../models/OnboardingTask.js";
import { Employee } from "../models/Employee.js";
import { can, roleIn } from "../permissions.js";
import { singleParam } from "../utils/query-param.js";
import { assignOnboardingForEmployee } from "../services/onboardingService.js";

export async function listTemplates(req: Request, res: Response): Promise<void> {
  const u = req.user!;
  if (!roleIn(can.employee.updateAny, u.role)) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const items = await OnboardingTemplate.find({}).sort({ name: 1 }).lean();
  res.json({ items });
}

export async function upsertTemplate(req: Request, res: Response): Promise<void> {
  const u = req.user!;
  if (u.role !== "ADMIN" && u.role !== "HR") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const schema = z.object({
    id: z.string().optional(),
    name: z.string().min(1),
    tasks: z
      .array(
        z.object({
          title: z.string(),
          description: z.string().optional(),
          dueDays: z.number(),
          assigneeRole: z.enum(["EMPLOYEE", "HR"]).optional(),
        }),
      )
      .default([]),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const { id, name, tasks } = parsed.data;
  if (id) {
    const inUse = await OnboardingTask.countDocuments({ templateId: id });
    if (inUse > 0 && (await OnboardingTemplate.findById(id))?.name !== name) {
      res.status(400).json({ error: "Template in use; cannot rename" });
      return;
    }
    const t = await OnboardingTemplate.findByIdAndUpdate(
      id,
      { $set: { name, tasks } },
      { new: true },
    ).lean();
    res.json({ template: t });
    return;
  }
  const t = await OnboardingTemplate.create({ name, tasks });
  res.status(201).json({ template: t.toObject() });
}

export async function myTasks(req: Request, res: Response): Promise<void> {
  const u = req.user!;
  if (!u.employeeId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const items = await OnboardingTask.find({ employeeId: u.employeeId }).sort({ dueDate: 1 }).lean();
  res.json({ items });
}

export async function completeTask(req: Request, res: Response): Promise<void> {
  const u = req.user!;
  const id = singleParam(req.params.id);
  const task = await OnboardingTask.findById(id);
  if (!task) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const isSelf = String(task.employeeId) === u.employeeId;
  const isHr = u.role === "HR" || u.role === "ADMIN";
  if (!isSelf && !isHr) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  if (task.assigneeRole === "EMPLOYEE" && !isSelf && !isHr) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  task.status = "done";
  task.completedAt = new Date();
  await task.save();
  res.json({ task });
}

export async function skipTask(req: Request, res: Response): Promise<void> {
  const u = req.user!;
  const id = singleParam(req.params.id);
  const task = await OnboardingTask.findById(id);
  if (!task || String(task.employeeId) !== u.employeeId) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  task.status = "skipped";
  await task.save();
  res.json({ task });
}

export async function assignEmployee(req: Request, res: Response): Promise<void> {
  const u = req.user!;
  if (!roleIn(can.employee.updateAny, u.role)) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const employeeId = singleParam(req.params.employeeId);
  await assignOnboardingForEmployee(new mongoose.Types.ObjectId(employeeId));
  const items = await OnboardingTask.find({ employeeId }).lean();
  res.json({ items });
}

export async function onboardingOverview(req: Request, res: Response): Promise<void> {
  const u = req.user!;
  if (u.role !== "HR" && u.role !== "ADMIN") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const emps = await Employee.find({ status: "onboarding" }).lean();
  const out = [];
  for (const e of emps) {
    const tasks = await OnboardingTask.find({ employeeId: e._id }).lean();
    const done = tasks.filter((t) => t.status === "done").length;
    out.push({ employee: e, progress: { done, total: tasks.length } });
  }
  res.json({ items: out });
}

export async function completeOnboarding(req: Request, res: Response): Promise<void> {
  const u = req.user!;
  if (u.role !== "HR" && u.role !== "ADMIN") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const employeeId = singleParam(req.params.employeeId);
  const tasks = await OnboardingTask.find({ employeeId });
  const pending = tasks.filter((t) => t.status === "pending");
  if (pending.length > 0) {
    res.status(400).json({ error: "Pending tasks remain" });
    return;
  }
  await Employee.findByIdAndUpdate(employeeId, { $set: { status: "active" } });
  res.json({ ok: true });
}
