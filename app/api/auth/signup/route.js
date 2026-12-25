import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { setAuthCookie, publicUser, roleForEmail, jsonError } from "@/lib/auth";
import { isMailConfigured } from "@/lib/mailer";
import { issueOtp, isEmailVerified } from "@/lib/otp";

export async function POST(req) {
  try {
    const { name, email, password } = await req.json();
    if (!name?.trim() || !email?.trim() || !password) return jsonError("Name, email and password are required.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return jsonError("Please enter a valid email address.");
    if (password.length < 6) return jsonError("Password must be at least 6 characters.");
    await connectDB();
    const cleanEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      if (isMailConfigured() && !isEmailVerified(existing) && existing.passwordHash
        && (await bcrypt.compare(password, existing.passwordHash))) {
        const result = await issueOtp(existing);
        return Response.json({
          needsVerification: true, email: cleanEmail, mailSent: result.sent, resendWait: result.wait,
        });
      }
      return jsonError("This email already has an account. Please log in.", 409);
    }
    const mailReady = isMailConfigured();
    const user = await User.create({
      name: name.trim(), email: cleanEmail,
      passwordHash: await bcrypt.hash(password, 10),
      provider: "email", role: roleForEmail(cleanEmail, "user"),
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
      needsVerification: true, email: cleanEmail, mailSent: result.sent, resendWait: result.wait,
    }, { status: 201 });
  } catch (e) { return jsonError(e.message || "Sign up failed.", 500); }
}
