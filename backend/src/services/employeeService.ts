import mongoose from "mongoose";
import type { Role } from "../types/roles.js";
import { Employee } from "../models/Employee.js";

export type Authed = { sub: string; role: Role; employeeId?: string };

export function listFilter(auth: Authed): Record<string, unknown> {
  if (auth.role === "ADMIN" || auth.role === "HR") return {};
  if (auth.role === "MANAGER" && auth.employeeId) {
    const eid = new mongoose.Types.ObjectId(auth.employeeId);
    return { $or: [{ managerId: eid }, { _id: eid }] };
  }
  if (auth.employeeId) return { _id: new mongoose.Types.ObjectId(auth.employeeId) };
  return { _id: null };
}

export async function canReadEmployee(auth: Authed, targetId: string): Promise<boolean> {
  const emp = await Employee.findById(targetId).lean();
  if (!emp) return false;
  if (auth.role === "ADMIN" || auth.role === "HR") return true;
  if (auth.role === "MANAGER" && auth.employeeId) {
    const self = auth.employeeId;
    return String(emp._id) === self || String(emp.managerId ?? "") === self;
  }
  return auth.employeeId === String(emp._id);
}

export function pickEmployeePatch(
  auth: Authed,
  body: Record<string, unknown>,
): Record<string, unknown> {
  if (auth.role === "EMPLOYEE") {
    const out: Record<string, unknown> = {};
    if (body.contact) out.contact = body.contact;
    if (body.address) out.address = body.address;
    return out;
  }
  if (auth.role === "MANAGER") return {};
  if (auth.role !== "ADMIN" && auth.role !== "HR") return {};
  const allowed = [
    "firstName",
    "lastName",
    "designation",
    "department",
    "managerId",
    "dateOfJoining",
    "status",
    "contact",
    "address",
    "employeeCode",
  ];
  const out: Record<string, unknown> = {};
  for (const k of allowed) {
    if (body[k] !== undefined) out[k] = body[k];
  }
  return out;
}
