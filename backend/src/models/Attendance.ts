import mongoose, { Schema, type InferSchemaType } from "mongoose";

const regularizationSchema = new Schema(
  {
    requestedAt: { type: Date, default: () => new Date() },
    reason: { type: String, default: "" },
    decidedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
  },
  { _id: false },
);

const attendanceSchema = new Schema(
  {
    employeeId: { type: Schema.Types.ObjectId, ref: "Employee", required: true, index: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    checkIn: { type: Date, default: null },
    checkOut: { type: Date, default: null },
    status: {
      type: String,
      enum: ["present", "absent", "half-day", "leave"],
      default: "absent",
    },
    regularization: { type: regularizationSchema, default: undefined },
  },
  { timestamps: true },
);

attendanceSchema.index({ employeeId: 1, date: 1 }, { unique: true });

export type AttendanceDoc = InferSchemaType<typeof attendanceSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Attendance =
  mongoose.models.Attendance ?? mongoose.model("Attendance", attendanceSchema);
