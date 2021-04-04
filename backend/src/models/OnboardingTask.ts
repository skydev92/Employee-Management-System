import mongoose, { Schema, type InferSchemaType } from "mongoose";

const onboardingTaskSchema = new Schema(
  {
    templateId: { type: Schema.Types.ObjectId, ref: "OnboardingTemplate", required: true },
    employeeId: { type: Schema.Types.ObjectId, ref: "Employee", required: true, index: true },
    title: { type: String, required: true },
    description: { type: String, default: "" },
    dueDate: { type: Date, required: true },
    assigneeRole: { type: String, enum: ["EMPLOYEE", "HR"], default: "EMPLOYEE" },
    status: {
      type: String,
      enum: ["pending", "done", "skipped"],
      default: "pending",
    },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export type OnboardingTaskDoc = InferSchemaType<typeof onboardingTaskSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const OnboardingTask =
  mongoose.models.OnboardingTask ?? mongoose.model("OnboardingTask", onboardingTaskSchema);
