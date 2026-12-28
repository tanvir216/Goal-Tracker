import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { connectDB } from "./db";
import { isMailConfigured } from "./mailer";
import User from "@/models/User";

export const COOKIE = "goal_tracker_token";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30;

export const DEFAULT_PREFERENCES = {
  reminderEnabled: false,
  reminderTime: "20:00",
  weeklyReportEnabled: false,
  timezone: "Asia/Dhaka",
  restDays: [],
};

export function publicPreferences(user) {
  const prefs = user?.preferences || {};
  return {
    reminderEnabled: !!prefs.reminderEnabled,
    reminderTime: "20:00", // cron দিনে একবার, রাত ৮টা ঢাকা
    weeklyReportEnabled: !!prefs.weeklyReportEnabled,
    timezone: typeof prefs.timezone === "string" && prefs.timezone.trim()
      ? prefs.timezone.trim() : DEFAULT_PREFERENCES.timezone,
    restDays: Array.isArray(prefs.restDays)
      ? [...new Set(prefs.restDays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort((a, b) => a - b)
      : [],
  };
}

export function adminEmails() {
  return (process.env.ADMIN_EMAILS || "")
    .split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
}
export function isAdminEmail(email) {
  return adminEmails().includes(String(email || "").toLowerCase());
}
export function roleForEmail(email, currentRole, verified) {
  if (verified === false) return "user";
  if (isAdminEmail(email)) return "admin";
  return currentRole || "user";
}
export function signToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) throw new Error("JWT_SECRET is not set or too short (use at least 32 random characters).");
  return jwt.sign(
    { sub: String(user._id), email: user.email, role: user.role, tv: user.tokenVersion || 0 },
    secret,
    { expiresIn: "30d" },
  );
}
function cookieOptions(maxAge) {
  return {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge,
    expires: new Date(Date.now() + maxAge * 1000),
    secure: process.env.NODE_ENV === "production",
  };
}
export async function setAuthCookie(user) {
  const store = await cookies();
  store.set(COOKIE, signToken(user), cookieOptions(SESSION_MAX_AGE));
}
export async function clearAuthCookie() {
  const store = await cookies();
  store.set(COOKIE, "", cookieOptions(0));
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
  const tokenVersion = payload.tv ?? 0;
  if (tokenVersion !== (user.tokenVersion || 0)) return null;
  if (isMailConfigured() && user.emailVerified === false) return null;
  const codePending = isMailConfigured() && user.googleId && !user.emailCodeVerifiedAt;
  const wanted = roleForEmail(user.email, user.role, codePending ? false : user.emailVerified);
  const last = user.lastActiveAt ? new Date(user.lastActiveAt).getTime() : 0;
  const touchDue = Date.now() - last > 5 * 60 * 1000;
  if (wanted !== user.role || touchDue) {
    // লেখা পেছনে হয়, page load আটকায় না।
    const set = {};
    if (wanted !== user.role) { user.role = wanted; set.role = wanted; }
    if (touchDue) { user.lastActiveAt = new Date(); set.lastActiveAt = user.lastActiveAt; }
    User.updateOne({ _id: user._id }, { $set: set }).catch(() => {}); // doc-এর save() অন্য route-এর জন্য অক্ষত
  }
  const issuedAt = payload.iat ? payload.iat * 1000 : 0;
  if (issuedAt && Date.now() - issuedAt > 24 * 60 * 60 * 1000) {
    try { await setAuthCookie(user); } catch {}
  }
  return user;
}
export function publicUser(user) {
  return {
    id: String(user._id), name: user.name, email: user.email,
    role: user.emailVerified === false || (isMailConfigured() && user.googleId && !user.emailCodeVerifiedAt)
      ? "user" : (user.role || "user"),
    avatar: user.avatar || "", avatarUrl: user.avatar || "", provider: user.provider, createdAt: user.createdAt,
    disabled: !!user.disabled,
    emailVerified: user.emailVerified !== false,
    emailCodeVerified: Boolean(user.emailCodeVerifiedAt),
    lastActiveAt: user.lastActiveAt || null,
    lastLoginAt: user.lastLoginAt || null,
    hasPassword: !!user.passwordHash,
    preferences: publicPreferences(user),
    shareEnabled: !!user.shareEnabled,
  };
}
export function jsonError(message, status = 400) {
  return Response.json({ error: message }, { status });
}
export function serverError(error, message = "Something went wrong. Please try again.") {
  console.error(message, error);
  return Response.json({ error: message }, { status: 500 });
}
