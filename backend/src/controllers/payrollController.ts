import type { Request, Response } from "express";
import { z } from "zod";
import mongoose from "mongoose";
import { SalaryStructure } from "../models/SalaryStructure.js";
import { Payslip } from "../models/Payslip.js";
import { can, roleIn } from "../permissions.js";
import { streamPayslipPdf } from "../services/payslipPdf.js";
import { singleParam } from "../utils/query-param.js";

type SalLine = { name: string; amount: number };

type SalDoc = {
  employeeId: mongoose.Types.ObjectId;
  basic: number;
  hra: number;
  allowances?: SalLine[];
  deductions?: SalLine[];
};

function computeFromStructure(s: SalDoc) {
  const allowanceSum = (s.allowances ?? []).reduce((a, x) => a + x.amount, 0);
  const deductionSum = (s.deductions ?? []).reduce((a, x) => a + x.amount, 0);
  const gross = s.basic + s.hra + allowanceSum;
  const net = gross - deductionSum;
  const lines = [
    { label: "Basic", amount: s.basic },
    { label: "HRA", amount: s.hra },
    ...(s.allowances ?? []).map((x) => ({ label: x.name, amount: x.amount })),
    ...(s.deductions ?? []).map((x) => ({ label: `Deduction: ${x.name}`, amount: -x.amount })),
  ];
  return { gross, deductions: deductionSum, net, lines };
}

export async function runPayroll(req: Request, res: Response): Promise<void> {
  const u = req.user!;
  if (!roleIn(can.payroll.generate, u.role)) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const schema = z.object({ month: z.string().regex(/^\d{4}-\d{2}$/) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const { month } = parsed.data;
  const structures = await SalaryStructure.find({}).lean();
  const results = [];
  for (const s of structures) {
    const { gross, deductions, net, lines } = computeFromStructure(s as unknown as SalDoc);
    const slip = await Payslip.findOneAndUpdate(
      { employeeId: s.employeeId, month },
      {
        $set: {
          employeeId: s.employeeId,
          month,
          gross,
          deductions,
          net,
          lines: lines.filter((l) => l.amount !== 0),
        },
      },
      { upsert: true, new: true },
    ).lean();
    results.push(slip);
  }
  res.json({ count: results.length, items: results });
}

export async function myPayslips(req: Request, res: Response): Promise<void> {
  const u = req.user!;
  if (!u.employeeId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const items = await Payslip.find({ employeeId: u.employeeId }).sort({ month: -1 }).lean();
  res.json({ items });
}

export async function downloadPayslip(req: Request, res: Response): Promise<void> {
  const u = req.user!;
  const id = singleParam(req.params.id);
  const slip = await Payslip.findById(id);
  if (!slip) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const targetEmp = String(slip.employeeId);
  if (roleIn(can.payroll.readAny, u.role)) {
    await streamPayslipPdf(res, slip);
    return;
  }
  if (u.employeeId === targetEmp) {
    await streamPayslipPdf(res, slip);
    return;
  }
  res.status(403).json({ error: "Forbidden" });
}
