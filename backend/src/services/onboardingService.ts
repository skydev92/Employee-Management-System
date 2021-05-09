import mongoose from "mongoose";
import { OnboardingTemplate } from "../models/OnboardingTemplate.js";
import { OnboardingTask } from "../models/OnboardingTask.js";
import { Employee } from "../models/Employee.js";

export async function assignOnboardingForEmployee(
  employeeId: mongoose.Types.ObjectId,
): Promise<void> {
  const tmpl = await OnboardingTemplate.findOne({ name: "Default" });
  if (!tmpl) return;
  const emp = await Employee.findById(employeeId);
  if (!emp) return;
  const start = emp.dateOfJoining ?? new Date();
  const existing = await OnboardingTask.countDocuments({ employeeId, templateId: tmpl._id });
  if (existing > 0) return;
  const rows = tmpl.tasks as ReadonlyArray<{
    title: string;
    description: string;
    dueDays: number;
    assigneeRole: "EMPLOYEE" | "HR";
  }>;
  const tasks = rows.map((row) => {
    const due = new Date(start);
    due.setDate(due.getDate() + row.dueDays);
    return {
      templateId: tmpl._id,
      employeeId,
      title: row.title,
      description: row.description,
      dueDate: due,
      assigneeRole: row.assigneeRole,
      status: "pending" as const,
    };
  });
  await OnboardingTask.insertMany(tasks);
}
