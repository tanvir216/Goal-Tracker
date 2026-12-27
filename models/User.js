import mongoose from "mongoose";

const PreferencesSchema = new mongoose.Schema({
  reminderEnabled: { type: Boolean, default: false },
  reminderTime: { type: String, default: "20:00" },
  weeklyReportEnabled: { type: Boolean, default: false },
  timezone: { type: String, default: "Asia/Dhaka" },
  restDays: { type: [Number], default: [] },
}, { _id: false });

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  passwordHash: { type: String, default: "" },
  googleId: { type: String, default: "", index: true },
  avatar: { type: String, default: "", maxlength: 2048 }, // profile photo LINK only, never an uploaded file
  provider: { type: String, enum: ["email", "google"], default: "email" },
  role: { type: String, enum: ["user", "admin"], default: "user" },
  disabled: { type: Boolean, default: false },
  emailVerified: { type: Boolean, default: undefined },
  emailCodeVerifiedAt: { type: Date, default: null },
  tokenVersion: { type: Number, default: 0 },
  otpHash: { type: String, default: "" },
  otpExpiresAt: { type: Date, default: null },
  otpAttempts: { type: Number, default: 0 },
  otpSentAt: { type: Date, default: null },
  resetOtpHash: { type: String, default: "" },
  resetOtpExpiresAt: { type: Date, default: null },
  resetOtpAttempts: { type: Number, default: 0 },
  resetOtpSentAt: { type: Date, default: null },
  preferences: { type: PreferencesSchema, default: () => ({}) },
  shareTokenHash: { type: String, default: "", index: true },
  shareExpiresAt: { type: Date, default: null },
  shareEnabled: { type: Boolean, default: false },
  lastReminderDate: { type: String, default: "" },
  lastWeeklyReportWeek: { type: String, default: "" },
  lastActiveAt: { type: Date, default: null },
  lastLoginAt: { type: Date, default: null },
}, { timestamps: true });

export default mongoose.models.User || mongoose.model("User", UserSchema);
