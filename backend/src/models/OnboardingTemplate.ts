import mongoose, { Schema, type InferSchemaType } from "mongoose";

const taskDefSchema = new Schema(
  {
    title: { type: String, required: true },
    description: { type: String, default: "" },
    dueDays: { type: Number, required: true },
    assigneeRole: { type: String, enum: ["EMPLOYEE", "HR"], default: "EMPLOYEE" },
  },
  { _id: false },
);

const onboardingTemplateSchema = new Schema(
  {
    name: { type: String, required: true, unique: true },
    tasks: { type: [taskDefSchema], default: [] },
  },
  { timestamps: true },
);

export type OnboardingTemplateDoc = InferSchemaType<typeof onboardingTemplateSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const OnboardingTemplate =
  mongoose.models.OnboardingTemplate ??
  mongoose.model("OnboardingTemplate", onboardingTemplateSchema);
