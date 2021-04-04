import mongoose, { Schema, type InferSchemaType } from "mongoose";

const leaveSchema = new Schema(
  {
    employeeId: { type: Schema.Types.ObjectId, ref: "Employee", required: true, index: true },
    type: { type: String, enum: ["CL", "SL", "PL"], required: true },
    from: { type: Date, required: true },
    to: { type: Date, required: true },
    days: { type: Number, required: true },
    reason: { type: String, default: "" },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "cancelled"],
      default: "pending",
    },
    decidedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    decisionNote: { type: String, default: "" },
  },
  { timestamps: true },
);

export type LeaveDoc = InferSchemaType<typeof leaveSchema> & { _id: mongoose.Types.ObjectId };

export const Leave = mongoose.models.Leave ?? mongoose.model("Leave", leaveSchema);
