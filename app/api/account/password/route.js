import bcrypt from "bcryptjs";
import { getCurrentUser, jsonError } from "@/lib/auth";

export async function POST(req) {
  const me = await getCurrentUser();
  if (!me) return jsonError("Please log in first.", 401);
  const body = await req.json().catch(() => ({}));
  const newPassword = body.newPassword || "";
  if (newPassword.length < 6) return jsonError("New password must be at least 6 characters.");
  if (me.passwordHash) {
    if (!body.currentPassword) return jsonError("Enter your current password.");
    if (!(await bcrypt.compare(body.currentPassword, me.passwordHash))) return jsonError("Current password is wrong.", 401);
  }
  me.passwordHash = await bcrypt.hash(newPassword, 10);
  await me.save();
  return Response.json({ ok: true, message: me.provider === "google" ? "Password set. You can now log in with email and password too." : "Password changed." });
}
