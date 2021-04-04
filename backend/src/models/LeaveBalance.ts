import mongoose, { Schema, type InferSchemaType } from "mongoose";

const leaveBalanceSchema = new Schema(
  {
    employeeId: { type: Schema.Types.ObjectId, ref: "Employee", required: true, index: true },
    year: { type: Number, required: true },
    balances: {
      CL: { type: Number, default: 0 },
      SL: { type: Number, default: 0 },
      PL: { type: Number, default: 0 },
    },
  },
  { timestamps: true },
);

leaveBalanceSchema.index({ employeeId: 1, year: 1 }, { unique: true });

export type LeaveBalanceDoc = InferSchemaType<typeof leaveBalanceSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const LeaveBalance =
  mongoose.models.LeaveBalance ?? mongoose.model("LeaveBalance", leaveBalanceSchema);
