import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { setAuthCookie, publicUser, roleForEmail, jsonError, touchActivity } from "@/lib/auth";

export async function POST(req) {
  try {
    const { email, password } = await req.json();
    if (!email?.trim() || !password) return jsonError("Email and password are required.");
    await connectDB();
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user || !user.passwordHash) return jsonError("Email or password is wrong. If you signed up with Google, use Google sign-in.", 401);
    if (!(await bcrypt.compare(password, user.passwordHash))) return jsonError("Email or password is wrong.", 401);
    if (user.disabled) return jsonError("Your account has been disabled by the admin. Please contact the admin.", 403);
    user.role = roleForEmail(user.email, user.role);
    await touchActivity(user, true);
    await setAuthCookie(user);
    return Response.json({ user: publicUser(user) });
  } catch (e) { return jsonError(e.message || "Login failed.", 500); }
}
