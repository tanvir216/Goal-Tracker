import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { jsonError } from "@/lib/auth";
import { isMailConfigured } from "@/lib/mailer";
import { issueOtp, isEmailVerified } from "@/lib/otp";

export async function POST(req) {
  try {
    const { email } = await req.json();
    if (!email?.trim()) return jsonError("Email is required.");
    if (!isMailConfigured()) return jsonError("Email sending is not set up yet.", 503);
    await connectDB();
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user || isEmailVerified(user) || user.disabled) {
      return Response.json({ ok: true, resendWait: 60 });
    }
    const result = await issueOtp(user);
    if (!result.sent && result.wait > 0 && result.wait < 60) {
      return Response.json({ ok: true, resendWait: result.wait });
    }
    if (!result.sent) return jsonError("Could not send the code. Please try again in a minute.", 502);
    return Response.json({ ok: true, resendWait: result.wait });
  } catch (e) { return jsonError(e.message || "Could not send the code.", 500); }
}
