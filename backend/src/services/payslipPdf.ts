import PDFDocument from "pdfkit";
import type { Response } from "express";
import type { Types } from "mongoose";
import { Employee } from "../models/Employee.js";

export type PayslipLike = {
  employeeId: Types.ObjectId;
  month: string;
  gross: number;
  deductions: number;
  net: number;
  lines?: { label: string; amount: number }[];
};

export async function streamPayslipPdf(res: Response, slip: PayslipLike): Promise<void> {
  const emp = await Employee.findById(slip.employeeId).lean();
  const doc = new PDFDocument({ margin: 50 });
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="payslip-${slip.month}-${emp?.employeeCode ?? slip.employeeId}.pdf"`,
  );
  doc.pipe(res);
  doc.fontSize(18).text("Payslip", { underline: true });
  doc.moveDown();
  doc.fontSize(11);
  if (emp) {
    doc.text(`${emp.firstName} ${emp.lastName} (${emp.employeeCode})`);
    doc.text(`${emp.designation} · ${emp.department}`);
  }
  doc.text(`Period: ${slip.month}`);
  doc.moveDown();
  doc.text(`Gross: ${slip.gross.toFixed(2)}`);
  doc.text(`Deductions: ${slip.deductions.toFixed(2)}`);
  doc.text(`Net pay: ${slip.net.toFixed(2)}`);
  doc.moveDown();
  doc.text("Lines:");
  for (const line of slip.lines ?? []) {
    doc.text(`  ${line.label}: ${line.amount.toFixed(2)}`);
  }
  doc.end();
}
