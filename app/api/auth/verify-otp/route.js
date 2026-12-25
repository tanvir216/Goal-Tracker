import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { setAuthCookie, publicUser, roleForEmail, jsonError, touchActivity } from "@/lib/auth";
import { checkOtp, isEmailVerified } from "@/lib/otp";

export async function POST(req) {
  try {
    const { email, code } = await req.json();
    if (!email?.trim() || !code) return jsonError("Email and code are required.");
    await connectDB();
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) return jsonError("Account not found. Please sign up again.", 404);
    if (user.disabled) return jsonError("Your account has been disabled by the admin. Please contact the admin.", 403);
    if (isEmailVerified(user)) {
      user.role = roleForEmail(user.email, user.role);
      await touchActivity(user, true);
      await setAuthCookie(user);
      return Response.json({ user: publicUser(user) });
    }
    const result = await checkOtp(user, code);
    if (!result.ok) return jsonError(result.error, 401);
    user.role = roleForEmail(user.email, user.role);
    await touchActivity(user, true);
    await setAuthCookie(user);
    return Response.json({ user: publicUser(user) });
  } catch (e) { return jsonError(e.message || "Verification failed.", 500); }
}
