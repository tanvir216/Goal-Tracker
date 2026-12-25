import mongoose from "mongoose";

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  passwordHash: { type: String, default: "" },
  googleId: { type: String, default: "", index: true },
  avatar: { type: String, default: "" },
  provider: { type: String, enum: ["email", "google"], default: "email" },
  role: { type: String, enum: ["user", "admin"], default: "user" },
  disabled: { type: Boolean, default: false },
  emailVerified: { type: Boolean, default: undefined },
  otpHash: { type: String, default: "" },
  otpExpiresAt: { type: Date, default: null },
  otpAttempts: { type: Number, default: 0 },
  otpSentAt: { type: Date, default: null },
  lastActiveAt: { type: Date, default: null },
  lastLoginAt: { type: Date, default: null },
}, { timestamps: true });

export default mongoose.models.User || mongoose.model("User", UserSchema);
