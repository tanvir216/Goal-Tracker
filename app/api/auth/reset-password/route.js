import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import {
  clearAuthCookie,
  roleForEmail,
  jsonError,
  serverError,
} from "@/lib/auth";
import {
  checkResetCode,
  clearOtpFields,
  clearResetFields,
  markEmailCodeVerified,
} from "@/lib/otp";
import { checkRateLimit, rateLimitResponse } from "@/lib/ratelimit";

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const newPassword =
      typeof body.newPassword === "string" ? body.newPassword : "";
    if (!email || !body.code) return jsonError("Email and code are required.");
    if (newPassword.length < 8)
      return jsonError("New password must be at least 8 characters.");
    const limited = await checkRateLimit(
      req,
      "reset-password",
      email,
      10,
      15 * 60,
    );
    if (!limited.ok) return rateLimitResponse(limited.retryAfter);
    await connectDB();
    const user = await User.findOne({ email });
    if (!user || user.disabled) {
      return jsonError(
        "This reset code is invalid or has expired. Please request a new code.",
        400,
      );
    }
    const result = await checkResetCode(user, body.code);
    if (!result.ok) return jsonError(result.error, 400);
    user.passwordHash = await bcrypt.hash(newPassword, 10);
    markEmailCodeVerified(user);
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    user.role = roleForEmail(user.email, user.role, true);
    clearResetFields(user);
    clearOtpFields(user);
    await user.save();
    await clearAuthCookie();
    return Response.json({
      ok: true,
      message: "Password reset. Please log in with your new password.",
    });
  } catch (e) {
    return serverError(e, "Password reset failed. Please try again.");
  }
}
