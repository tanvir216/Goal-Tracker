import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { jsonError, serverError } from "@/lib/auth";
import { isMailConfigured } from "@/lib/mailer";
import { issueOtp, hasCompletedEmailCode } from "@/lib/otp";
import { checkRateLimit, rateLimitResponse } from "@/lib/ratelimit";

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!email) return jsonError("Email is required.");
    const limited = await checkRateLimit(req, "resend-otp", email, 5, 60 * 60);
    if (!limited.ok) return rateLimitResponse(limited.retryAfter);
    const byIp = await checkRateLimit(req, "resend-otp-ip", "", 20, 60 * 60);
    if (!byIp.ok) return rateLimitResponse(byIp.retryAfter);
    if (!isMailConfigured())
      return jsonError("Email sending is not set up yet.", 503);
    await connectDB();
    const user = await User.findOne({ email });
    if (!user || hasCompletedEmailCode(user) || user.disabled) {
      return Response.json({ ok: true, resendWait: 60 });
    }
    const result = await issueOtp(user);
    if (!result.sent && result.wait > 0) {
      return Response.json({ ok: true, resendWait: result.wait });
    }
    if (!result.sent)
      return jsonError(
        "Could not send the code. Please try again in a minute.",
        502,
      );
    return Response.json({ ok: true, resendWait: result.wait });
  } catch (e) {
    return serverError(e, "Could not send the code. Please try again.");
  }
}
