import mongoose from "mongoose";

export type Role = "student" | "instructor" | "admin" | "unverified";

const UserSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, index: true },
    passwordHash: { type: String, required: true },
    verified: { type: Boolean, default: false },
    roles: { type: [String], default: ["unverified"] },
    name:String,
    verifyTokenHash: { type: String, default: null },
    verifyTokenExpiresAt: { type: Date, default: null },
    tokenVersion: { type: Number, default: 0 },
    refreshTokenHash: { type: String, default: '' }
  },
  { timestamps: true }
);

export const UserModel = mongoose.model("User", UserSchema);
