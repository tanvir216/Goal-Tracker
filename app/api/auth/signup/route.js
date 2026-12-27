import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { setAuthCookie, publicUser, roleForEmail, jsonError, serverError } from "@/lib/auth";
import { isMailConfigured } from "@/lib/mailer";
import { issueOtp, isEmailVerified, clearResetFields } from "@/lib/otp";
import { checkRateLimit, rateLimitResponse } from "@/lib/ratelimit";

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!name || !email || !password) return jsonError("Name, email and password are required.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return jsonError("Please enter a valid email address.");
    if (password.length < 6) return jsonError("Password must be at least 6 characters.");
    const byEmail = await checkRateLimit(req, "signup", email, 5, 60 * 60);
    if (!byEmail.ok) return rateLimitResponse(byEmail.retryAfter);
    const byIp = await checkRateLimit(req, "signup-ip", "", 20, 60 * 60);
    if (!byIp.ok) return rateLimitResponse(byIp.retryAfter);
    await connectDB();
    const existing = await User.findOne({ email });
    if (existing) {
      if (isEmailVerified(existing) || !isMailConfigured()) {
        return jsonError("This email already has an account. Please log in.", 409);
      }
      if (existing.disabled) {
        return jsonError("Your account has been disabled by the admin. Please contact the admin.", 403);
      }
      existing.name = name.slice(0, 100);
      existing.passwordHash = await bcrypt.hash(password, 10);
      if (!existing.googleId) existing.provider = "email";
      existing.role = roleForEmail(email, existing.role, false);
      existing.tokenVersion = (existing.tokenVersion || 0) + 1;
      clearResetFields(existing);
      await existing.save();
      const result = await issueOtp(existing);
      return Response.json({
        needsVerification: true, email, mailSent: result.sent, resendWait: result.wait,
      });
    }
    const mailReady = isMailConfigured();
    const user = await User.create({
      name: name.slice(0, 100), email,
      passwordHash: await bcrypt.hash(password, 10),
      provider: "email", role: roleForEmail(email, "user", mailReady ? false : true),
      emailVerified: mailReady ? false : true,
      lastActiveAt: new Date(), lastLoginAt: new Date(),
    });
    if (!mailReady) {
      console.warn("Email verification skipped: BREVO_API_KEY or MAIL_FROM is not set.");
      await setAuthCookie(user);
      return Response.json({ user: publicUser(user) }, { status: 201 });
    }
    const result = await issueOtp(user, { force: true });
    return Response.json({
      needsVerification: true, email, mailSent: result.sent, resendWait: result.wait,
    }, { status: 201 });
  } catch (e) { return serverError(e, "Sign up failed. Please try again."); }
}
