import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { setAuthCookie, publicUser, roleForEmail, jsonError } from "@/lib/auth";

export async function POST(req) {
  try {
    const { name, email, password } = await req.json();
    if (!name?.trim() || !email?.trim() || !password) return jsonError("Name, email and password are required.");
    if (password.length < 6) return jsonError("Password must be at least 6 characters.");
    await connectDB();
    const cleanEmail = email.trim().toLowerCase();
    if (await User.findOne({ email: cleanEmail })) return jsonError("This email already has an account. Please log in.", 409);
    const user = await User.create({
      name: name.trim(), email: cleanEmail,
      passwordHash: await bcrypt.hash(password, 10),
      provider: "email", role: roleForEmail(cleanEmail, "user"), lastActiveAt: new Date(), lastLoginAt: new Date(),
    });
    await setAuthCookie(user);
    return Response.json({ user: publicUser(user) }, { status: 201 });
  } catch (e) { return jsonError(e.message || "Sign up failed.", 500); }
}
