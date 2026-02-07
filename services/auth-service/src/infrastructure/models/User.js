import mongoose from "mongoose";
const UserSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true, index: true },
    passwordHash: { type: String, required: true },
    verified: { type: Boolean, default: false },
    roles: { type: [String], default: ["student"] },
    verifyTokenHash: { type: String, default: null },
    verifyTokenExpiresAt: { type: Date, default: null },
    refreshTokenHash: { type: String, default: null }
}, { timestamps: true });
export const UserModel = mongoose.model("User", UserSchema);
//# sourceMappingURL=User.js.map