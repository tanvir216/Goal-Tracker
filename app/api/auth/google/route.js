import { OAuth2Client } from "google-auth-library";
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
import { isMailConfigured } from "@/lib/mailer";
import {
  clearResetFields,
  hasCompletedEmailCode,
  issueOtp,
  resendWaitSeconds,
} from "@/lib/otp";
import { checkRateLimit, rateLimitResponse } from "@/lib/ratelimit";
import { validateAvatarUrl } from "@/lib/avatar";

export async function POST(req) {
  try {
    const clientId =
      process.env.GOOGLE_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!clientId)
      return jsonError(
        "Google sign-in is not set up yet. Please try email sign-in.",
        503,
      );
    const byIp = await checkRateLimit(req, "google-login-ip", "", 30, 15 * 60);
    if (!byIp.ok) return rateLimitResponse(byIp.retryAfter);
    const body = await req.json().catch(() => ({}));
    if (!body.credential) return jsonError("Google credential is missing.");
    let payload;
    try {
      const client = new OAuth2Client(clientId);
      const ticket = await client.verifyIdToken({
        idToken: body.credential,
        audience: clientId,
      });
      payload = ticket.getPayload();
    } catch {
      return jsonError(
        "Google sign-in could not be verified. Please try again.",
        401,
      );
    }
    if (!payload?.email || !payload.email_verified)
      return jsonError("Google email could not be verified.", 401);
    await connectDB();
    const email = payload.email.toLowerCase();
    const byEmail = await checkRateLimit(
      req,
      "google-login",
      email,
      10,
      15 * 60,
    );
    if (!byEmail.ok) return rateLimitResponse(byEmail.retryAfter);
    const mailReady = isMailConfigured();
    let user = await User.findOne({
      $or: [{ googleId: payload.sub }, { email }],
    });
    if (!user) {
      user = await User.create({
        name: (payload.name || email.split("@")[0]).slice(0, 100),
        email,
        googleId: payload.sub,
        avatar: validateAvatarUrl(payload.picture || "").value || "",
        provider: "google",
        role: roleForEmail(email, "user", !mailReady),
        emailVerified: !mailReady,
        lastActiveAt: new Date(),
      });
    } else {
      if (user.disabled)
        return jsonError(
          "Your account has been disabled by the admin. Please contact the admin.",
          403,
        );
      if (user.emailVerified === false) {
        user.passwordHash = "";
        user.tokenVersion = (user.tokenVersion || 0) + 1;
      }
      user.googleId = user.googleId || payload.sub;
      if (!user.avatar)
        user.avatar = validateAvatarUrl(payload.picture || "").value || "";
      clearResetFields(user);
    }
    if (mailReady && !hasCompletedEmailCode(user)) {
      user.role = "user";
      await user.save();
      const codeAlreadySent =
        Boolean(user.otpHash) &&
        user.otpExpiresAt &&
        new Date(user.otpExpiresAt).getTime() > Date.now() &&
        resendWaitSeconds(user) > 0;
      const result = await issueOtp(user);
      return Response.json({
        needsVerification: true,
        email: user.email,
        mailSent: result.sent || (codeAlreadySent && !result.sent),
        resendWait: result.wait,
      });
    }
    user.emailVerified = true;
    user.role = roleForEmail(user.email, user.role, true);
    await touchActivity(user, true);
    await setAuthCookie(user);
    return Response.json({ user: publicUser(user) });
  } catch (e) {
    return serverError(e, "Google sign-in failed. Please try again.");
  }
}
