import type { Request, Response } from "express";
import { AuditLog } from "../models/AuditLog.js";

export async function listAudit(req: Request, res: Response): Promise<void> {
  const targetId = String(req.query.targetId ?? "");
  const filter = targetId ? { targetId } : {};
  const items = await AuditLog.find(filter).sort({ createdAt: -1 }).limit(200).lean();
  res.json({ items });
}
