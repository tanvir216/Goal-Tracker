import { OAuth2Client } from "google-auth-library";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { setAuthCookie, publicUser, roleForEmail, jsonError, serverError, touchActivity } from "@/lib/auth";
import { clearOtpFields, clearResetFields } from "@/lib/otp";

export async function POST(req) {
  try {
    const clientId = process.env.GOOGLE_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!clientId) return jsonError("Google sign-in is not set up yet. Please try email sign-in.", 503);
    const body = await req.json().catch(() => ({}));
    if (!body.credential) return jsonError("Google credential is missing.");
    let payload;
    try {
      const client = new OAuth2Client(clientId);
      const ticket = await client.verifyIdToken({ idToken: body.credential, audience: clientId });
      payload = ticket.getPayload();
    } catch {
      return jsonError("Google sign-in could not be verified. Please try again.", 401);
    }
    if (!payload?.email || !payload.email_verified) return jsonError("Google email could not be verified.", 401);
    await connectDB();
    const email = payload.email.toLowerCase();
    let user = await User.findOne({ $or: [{ googleId: payload.sub }, { email }] });
    if (!user) {
      user = await User.create({
        name: payload.name || email.split("@")[0], email, googleId: payload.sub,
        avatar: payload.picture || "", provider: "google",
        role: roleForEmail(email, "user", true), emailVerified: true,
        lastActiveAt: new Date(), lastLoginAt: new Date(),
      });
    } else {
      if (user.disabled) return jsonError("Your account has been disabled by the admin. Please contact the admin.", 403);
      if (user.emailVerified === false) {
        user.passwordHash = "";
        user.tokenVersion = (user.tokenVersion || 0) + 1;
      }
      user.googleId = user.googleId || payload.sub;
      user.avatar = user.avatar || payload.picture || "";
      user.emailVerified = true;
      user.role = roleForEmail(user.email, user.role, true);
      clearOtpFields(user);
      clearResetFields(user);
      await touchActivity(user, true);
    }
    await setAuthCookie(user);
    return Response.json({ user: publicUser(user) });
  } catch (e) { return serverError(e, "Google sign-in failed. Please try again."); }
}
