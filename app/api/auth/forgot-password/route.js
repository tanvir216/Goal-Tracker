import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { jsonError, serverError } from "@/lib/auth";
import { isMailConfigured } from "@/lib/mailer";
import { issueResetCode } from "@/lib/otp";
import { checkRateLimit, rateLimitResponse } from "@/lib/ratelimit";

const OK_MESSAGE =
  "If an account exists for this email, a reset code has been sent.";

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!email) return jsonError("Email is required.");
    const limited = await checkRateLimit(
      req,
      "forgot-password",
      email,
      5,
      60 * 60,
    );
    if (!limited.ok) return rateLimitResponse(limited.retryAfter);
    const byIp = await checkRateLimit(
      req,
      "forgot-password-ip",
      "",
      20,
      60 * 60,
    );
    if (!byIp.ok) return rateLimitResponse(byIp.retryAfter);
    if (!isMailConfigured()) {
      console.warn(
        "Password reset requested but BREVO_API_KEY or MAIL_FROM is not set.",
      );
      return Response.json({ ok: true, message: OK_MESSAGE, resendWait: 60 });
    }
    await connectDB();
    const user = await User.findOne({ email });
    if (user && !user.disabled) {
      await issueResetCode(user);
    }
    return Response.json({ ok: true, message: OK_MESSAGE, resendWait: 60 });
  } catch (e) {
    return serverError(e, "Could not send the reset code. Please try again.");
  }
}
