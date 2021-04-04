import mongoose, { Schema, type InferSchemaType } from "mongoose";

const lineSchema = new Schema(
  { label: { type: String, required: true }, amount: { type: Number, required: true } },
  { _id: false },
);

const payslipSchema = new Schema(
  {
    employeeId: { type: Schema.Types.ObjectId, ref: "Employee", required: true, index: true },
    month: { type: String, required: true, match: /^\d{4}-\d{2}$/ },
    gross: { type: Number, required: true },
    deductions: { type: Number, required: true },
    net: { type: Number, required: true },
    lines: { type: [lineSchema], default: [] },
  },
  { timestamps: true },
);

payslipSchema.index({ employeeId: 1, month: 1 }, { unique: true });

export type PayslipDoc = InferSchemaType<typeof payslipSchema> & { _id: mongoose.Types.ObjectId };

export const Payslip = mongoose.models.Payslip ?? mongoose.model("Payslip", payslipSchema);
