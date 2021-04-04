import mongoose, { Schema, type InferSchemaType } from "mongoose";

const lineSchema = new Schema(
  { name: { type: String, required: true }, amount: { type: Number, required: true } },
  { _id: false },
);

const salaryStructureSchema = new Schema(
  {
    employeeId: { type: Schema.Types.ObjectId, ref: "Employee", required: true, index: true },
    effectiveFrom: { type: Date, required: true },
    basic: { type: Number, required: true },
    hra: { type: Number, default: 0 },
    allowances: { type: [lineSchema], default: [] },
    deductions: { type: [lineSchema], default: [] },
  },
  { timestamps: true },
);

export type SalaryStructureDoc = InferSchemaType<typeof salaryStructureSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const SalaryStructure =
  mongoose.models.SalaryStructure ?? mongoose.model("SalaryStructure", salaryStructureSchema);
