import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { connectDB } from "./db";
import User from "@/models/User";

export const COOKIE = "goal_tracker_token";

export function adminEmails() {
  return (process.env.ADMIN_EMAILS || "")
    .split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
}
export function isAdminEmail(email) {
  return adminEmails().includes(String(email || "").toLowerCase());
}
export function roleForEmail(email, currentRole) {
  if (isAdminEmail(email)) return "admin";
  return currentRole || "user";
}
export function signToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) throw new Error("JWT_SECRET is not set or too short (use at least 32 random characters).");
  return jwt.sign({ sub: String(user._id), email: user.email, role: user.role }, secret, { expiresIn: "30d" });
}
export async function setAuthCookie(user) {
  const store = await cookies();
  store.set(COOKIE, signToken(user), {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30,
    secure: process.env.NODE_ENV === "production",
  });
}
export async function clearAuthCookie() {
  const store = await cookies();
  store.set(COOKIE, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
}
export async function touchActivity(user, login = false) {
  const now = new Date();
  const last = user.lastActiveAt ? new Date(user.lastActiveAt).getTime() : 0;
  let changed = false;
  if (login) { user.lastLoginAt = now; changed = true; }
  if (login || now.getTime() - last > 5 * 60 * 1000) { user.lastActiveAt = now; changed = true; }
  if (changed) await user.save();
  return user;
}
export async function getCurrentUser() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (!token || !process.env.JWT_SECRET) return null;
  let payload;
  try { payload = jwt.verify(token, process.env.JWT_SECRET); } catch { return null; }
  await connectDB();
  const user = await User.findById(payload.sub);
  if (!user || user.disabled) return null;
  const wanted = roleForEmail(user.email, user.role);
  if (wanted !== user.role) user.role = wanted;
  await touchActivity(user);
  return user;
}
export function publicUser(user) {
  return {
    id: String(user._id), name: user.name, email: user.email, role: user.role,
    avatar: user.avatar || "", provider: user.provider, createdAt: user.createdAt,
    disabled: !!user.disabled,
    lastActiveAt: user.lastActiveAt || null,
    lastLoginAt: user.lastLoginAt || null,
    hasPassword: !!user.passwordHash,
  };
}
export function jsonError(message, status = 400) {
  return Response.json({ error: message }, { status });
}
