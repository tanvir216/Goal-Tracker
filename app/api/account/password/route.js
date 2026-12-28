import bcrypt from "bcryptjs";
import { getCurrentUser, jsonError, serverError, setAuthCookie } from "@/lib/auth";
import { checkRateLimit, rateLimitResponse } from "@/lib/ratelimit";

export async function POST(req) {
  try {
    const me = await getCurrentUser();
    if (!me) return jsonError("Please log in first.", 401);
    const limited = await checkRateLimit(req, "password-change", String(me._id), 10, 3600);
    if (!limited.ok) return rateLimitResponse(limited.retryAfter);
    const body = await req.json().catch(() => ({}));
    const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
    if (newPassword.length < 8) return jsonError("New password must be at least 8 characters.");
    const hadPassword = !!me.passwordHash;
    if (hadPassword) {
      if (!body.currentPassword) return jsonError("Enter your current password.");
      if (!(await bcrypt.compare(body.currentPassword, me.passwordHash))) return jsonError("Current password is wrong.", 401);
    }
    me.passwordHash = await bcrypt.hash(newPassword, 10);
    me.tokenVersion = (me.tokenVersion || 0) + 1;
    await me.save();
    await setAuthCookie(me);
    return Response.json({
      ok: true,
      message: hadPassword ? "Password changed." : "Password set. You can now log in with email and password too.",
    });
  } catch (e) { return serverError(e, "Could not change your password. Please try again."); }
}
