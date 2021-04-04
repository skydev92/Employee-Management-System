import mongoose, { Schema, type InferSchemaType } from "mongoose";

const reviewCycleSchema = new Schema(
  {
    name: { type: String, required: true },
    period: { type: String, required: true },
    openFrom: { type: Date, required: true },
    openTo: { type: Date, required: true },
    status: { type: String, enum: ["draft", "open", "closed"], default: "open" },
  },
  { timestamps: true },
);

export type ReviewCycleDoc = InferSchemaType<typeof reviewCycleSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const ReviewCycle =
  mongoose.models.ReviewCycle ?? mongoose.model("ReviewCycle", reviewCycleSchema);
