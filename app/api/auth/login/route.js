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
import {
  issueOtp,
  verificationRequired,
  hasCompletedEmailCode,
} from "@/lib/otp";
import { isMailConfigured } from "@/lib/mailer";
import { checkRateLimit, rateLimitResponse } from "@/lib/ratelimit";

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!email || !password)
      return jsonError("Email and password are required.");
    const byEmail = await checkRateLimit(req, "login", email, 10, 15 * 60);
    if (!byEmail.ok) return rateLimitResponse(byEmail.retryAfter);
    const byIp = await checkRateLimit(req, "login-ip", "", 30, 15 * 60);
    if (!byIp.ok) return rateLimitResponse(byIp.retryAfter);
    await connectDB();
    const user = await User.findOne({ email });
    if (!user || !user.passwordHash)
      return jsonError(
        "Email or password is wrong. If you signed up with Google, use Google sign-in.",
        401,
      );
    if (!(await bcrypt.compare(password, user.passwordHash)))
      return jsonError("Email or password is wrong.", 401);
    if (user.disabled)
      return jsonError(
        "Your account has been disabled by the admin. Please contact the admin.",
        403,
      );
    if (verificationRequired(user)) {
      const result = await issueOtp(user);
      return Response.json(
        {
          error:
            "Please verify your email first. We sent a 6-digit code to your email.",
          needsVerification: true,
          email: user.email,
          mailSent: result.sent,
          resendWait: result.wait,
        },
        { status: 403 },
      );
    }
    user.role = roleForEmail(
      user.email,
      user.role,
      isMailConfigured() && user.googleId && !hasCompletedEmailCode(user)
        ? false
        : user.emailVerified,
    );
    await touchActivity(user, true);
    await setAuthCookie(user);
    return Response.json({ user: publicUser(user) });
  } catch (e) {
    return serverError(e, "Login failed. Please try again.");
  }
}
