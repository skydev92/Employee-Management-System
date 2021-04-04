import mongoose, { Schema, type InferSchemaType } from "mongoose";

const reviewSchema = new Schema(
  {
    cycleId: { type: Schema.Types.ObjectId, ref: "ReviewCycle", required: true, index: true },
    employeeId: { type: Schema.Types.ObjectId, ref: "Employee", required: true, index: true },
    managerId: { type: Schema.Types.ObjectId, ref: "Employee", required: true },
    selfRatings: { type: Schema.Types.Mixed, default: {} },
    selfComments: { type: String, default: "" },
    managerRatings: { type: Schema.Types.Mixed, default: {} },
    managerComments: { type: String, default: "" },
    finalRating: { type: String, default: "" },
    status: {
      type: String,
      enum: ["draft", "self_submitted", "manager_submitted", "finalized"],
      default: "draft",
    },
    finalizedAt: { type: Date, default: null },
    finalizedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true },
);

reviewSchema.index({ cycleId: 1, employeeId: 1 }, { unique: true });

export type ReviewDoc = InferSchemaType<typeof reviewSchema> & { _id: mongoose.Types.ObjectId };

export const Review = mongoose.models.Review ?? mongoose.model("Review", reviewSchema);
