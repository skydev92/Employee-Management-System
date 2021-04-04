import mongoose, { Schema, type InferSchemaType } from "mongoose";

const addressSchema = new Schema(
  {
    line1: { type: String, default: "" },
    city: { type: String, default: "" },
    state: { type: String, default: "" },
    zip: { type: String, default: "" },
    country: { type: String, default: "" },
  },
  { _id: false },
);

const employeeSchema = new Schema(
  {
    employeeCode: { type: String, required: true, unique: true, index: true },
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    designation: { type: String, default: "" },
    department: { type: String, default: "" },
    managerId: { type: Schema.Types.ObjectId, ref: "Employee", default: null },
    dateOfJoining: { type: Date, required: true },
    status: {
      type: String,
      enum: ["active", "onboarding", "terminated"],
      default: "active",
    },
    contact: {
      phone: { type: String, default: "" },
      emergencyContact: { type: String, default: "" },
    },
    address: { type: addressSchema, default: () => ({}) },
  },
  { timestamps: true },
);

export type EmployeeDoc = InferSchemaType<typeof employeeSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Employee =
  mongoose.models.Employee ?? mongoose.model("Employee", employeeSchema);
