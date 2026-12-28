import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import {
  setAuthCookie,
  publicUser,
  roleForEmail,
  jsonError,
  serverError,
  touchActivity,
} from "@/lib/auth";
import { checkOtp, hasCompletedEmailCode } from "@/lib/otp";
import { checkRateLimit, rateLimitResponse } from "@/lib/ratelimit";

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!email || !body.code) return jsonError("Email and code are required.");
    const newPassword =
      typeof body.newPassword === "string" && body.newPassword
        ? body.newPassword
        : "";
    if (newPassword && newPassword.length < 8)
      return jsonError("New password must be at least 8 characters.");
    const limited = await checkRateLimit(req, "verify-otp", email, 10, 15 * 60);
    if (!limited.ok) return rateLimitResponse(limited.retryAfter);
    await connectDB();
    const user = await User.findOne({ email });
    if (!user)
      return jsonError("Account not found. Please sign up again.", 404);
    if (user.disabled)
      return jsonError(
        "Your account has been disabled by the admin. Please contact the admin.",
        403,
      );
    if (hasCompletedEmailCode(user)) {
      return jsonError("This email is already verified. Please log in.", 400);
    }
    const result = await checkOtp(user, body.code);
    if (!result.ok) return jsonError(result.error, 401);
    if (newPassword) {
      user.passwordHash = await bcrypt.hash(newPassword, 10);
      user.tokenVersion = (user.tokenVersion || 0) + 1;
    }
    user.role = roleForEmail(user.email, user.role, true);
    await touchActivity(user, true);
    await setAuthCookie(user);
    return Response.json({ user: publicUser(user) });
  } catch (e) {
    return serverError(e, "Verification failed. Please try again.");
  }
}
