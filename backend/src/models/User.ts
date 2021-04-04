import mongoose, { Schema, type InferSchemaType } from "mongoose";
import bcrypt from "bcrypt";
const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ["ADMIN", "HR", "MANAGER", "EMPLOYEE"],
      required: true,
    },
    employeeId: {
      type: Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
      index: true,
    },
    refreshTokenHash: { type: String, default: null },
  },
  { timestamps: true },
);

userSchema.pre("save", async function preSave(next) {
  if (!this.isModified("passwordHash")) return next();
  if (String(this.passwordHash).startsWith("$2")) return next();
  const rounds = 10;
  this.passwordHash = await bcrypt.hash(this.passwordHash, rounds);
  next();
});

userSchema.methods.comparePassword = async function comparePassword(plain: string) {
  return bcrypt.compare(plain, this.passwordHash as string);
};

export type UserDoc = InferSchemaType<typeof userSchema> & {
  _id: mongoose.Types.ObjectId;
  comparePassword: (plain: string) => Promise<boolean>;
};

export const User = mongoose.models.User ?? mongoose.model("User", userSchema);
