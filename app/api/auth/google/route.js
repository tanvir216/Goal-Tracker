import { OAuth2Client } from "google-auth-library";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { setAuthCookie, publicUser, roleForEmail, jsonError, touchActivity } from "@/lib/auth";

export async function POST(req) {
  try {
    const clientId = process.env.GOOGLE_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!clientId) return jsonError("Google sign-in is not set up yet. Add GOOGLE_CLIENT_ID and NEXT_PUBLIC_GOOGLE_CLIENT_ID in .env.local (see SETUP-BN.md).", 503);
    const { credential } = await req.json();
    if (!credential) return jsonError("Google credential is missing.");
    const client = new OAuth2Client(clientId);
    const ticket = await client.verifyIdToken({ idToken: credential, audience: clientId });
    const payload = ticket.getPayload();
    if (!payload?.email || !payload.email_verified) return jsonError("Google email could not be verified.", 401);
    await connectDB();
    const email = payload.email.toLowerCase();
    let user = await User.findOne({ $or: [{ googleId: payload.sub }, { email }] });
    if (!user) {
      user = await User.create({
        name: payload.name || email.split("@")[0], email, googleId: payload.sub,
        avatar: payload.picture || "", provider: "google", role: roleForEmail(email, "user"), emailVerified: true, lastActiveAt: new Date(), lastLoginAt: new Date(),
      });
    } else {
      if (user.disabled) return jsonError("Your account has been disabled by the admin. Please contact the admin.", 403);
      user.googleId = user.googleId || payload.sub;
      user.avatar = user.avatar || payload.picture || "";
      user.role = roleForEmail(email, user.role);
      user.emailVerified = true;
      user.otpHash = "";
      user.otpExpiresAt = null;
      await touchActivity(user, true);
    }
    await setAuthCookie(user);
    return Response.json({ user: publicUser(user) });
  } catch (e) { return jsonError(e.message || "Google sign-in failed.", 500); }
}
