import crypto from "crypto";
import { isMailConfigured, sendOtpEmail, sendResetEmail } from "./mailer.js";

export const OTP_TTL_MS = 10 * 60 * 1000;
export const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;

export function isEmailVerified(user) {
  return user.emailVerified !== false;
}

export function verificationRequired(user) {
  return isMailConfigured() && !isEmailVerified(user);
}

export function hasCompletedEmailCode(user) {
  return Boolean(user?.emailCodeVerifiedAt);
}

export function markEmailCodeVerified(user) {
  user.emailVerified = true;
  user.emailCodeVerifiedAt = user.emailCodeVerifiedAt || new Date();
}

function hashCode(email, code, purpose = "otp") {
  const pepper = process.env.JWT_SECRET || "goal-tracker-otp";
  return crypto.createHash("sha256").update(`${purpose}:${email}:${code}:${pepper}`).digest("hex");
}

function waitSeconds(sentAt) {
  if (!sentAt) return 0;
  const elapsed = Date.now() - new Date(sentAt).getTime();
  return Math.max(0, Math.ceil((OTP_RESEND_COOLDOWN_MS - elapsed) / 1000));
}

export function resendWaitSeconds(user) {
  return waitSeconds(user.otpSentAt);
}

export function clearOtpFields(user) {
  user.otpHash = "";
  user.otpExpiresAt = null;
  user.otpAttempts = 0;
  user.otpSentAt = null;
}

export function clearResetFields(user) {
  user.resetOtpHash = "";
  user.resetOtpExpiresAt = null;
  user.resetOtpAttempts = 0;
  user.resetOtpSentAt = null;
}

export async function issueOtp(user, { force = false } = {}) {
  const wait = resendWaitSeconds(user);
  if (!force && wait > 0) return { sent: false, wait };
  const code = String(crypto.randomInt(100000, 1000000));
  user.otpHash = hashCode(user.email, code);
  user.otpExpiresAt = new Date(Date.now() + OTP_TTL_MS);
  user.otpAttempts = 0;
  user.otpSentAt = new Date();
  await user.save();
  const sent = await sendOtpEmail({ email: user.email, name: user.name, code });
  return { sent, wait: 60 };
}

function codeMatches(storedHash, email, code, purpose) {
  const expected = Buffer.from(String(storedHash || ""));
  const actual = Buffer.from(hashCode(email, code, purpose));
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

export async function checkOtp(user, code) {
  const clean = String(code || "").replace(/\D/g, "");
  if (clean.length !== 6) return { ok: false, error: "Enter the 6-digit code from your email." };
  if (!user.otpHash || !user.otpExpiresAt) return { ok: false, error: "No code is active. Please request a new code." };
  if (new Date(user.otpExpiresAt).getTime() < Date.now()) {
    return { ok: false, error: "This code has expired. Please request a new code." };
  }
  if ((user.otpAttempts || 0) >= OTP_MAX_ATTEMPTS) {
    return { ok: false, error: "Too many wrong attempts. Please request a new code." };
  }
  if (!codeMatches(user.otpHash, user.email, clean, "otp")) {
    user.otpAttempts = (user.otpAttempts || 0) + 1;
    await user.save();
    const left = OTP_MAX_ATTEMPTS - user.otpAttempts;
    return {
      ok: false,
      error: left > 0
        ? `Wrong code. ${left} attempt${left === 1 ? "" : "s"} left.`
        : "Too many wrong attempts. Please request a new code.",
    };
  }
  markEmailCodeVerified(user);
  clearOtpFields(user);
  await user.save();
  return { ok: true };
}

export async function issueResetCode(user, { force = false } = {}) {
  const wait = waitSeconds(user.resetOtpSentAt);
  if (!force && wait > 0) return { sent: false, wait };
  const code = String(crypto.randomInt(100000, 1000000));
  user.resetOtpHash = hashCode(user.email, code, "reset");
  user.resetOtpExpiresAt = new Date(Date.now() + OTP_TTL_MS);
  user.resetOtpAttempts = 0;
  user.resetOtpSentAt = new Date();
  await user.save();
  const sent = await sendResetEmail({ email: user.email, name: user.name, code });
  return { sent, wait: 60 };
}

export async function checkResetCode(user, code) {
  const generic = "This reset code is invalid or has expired. Please request a new code.";
  const clean = String(code || "").replace(/\D/g, "");
  if (clean.length !== 6) return { ok: false, error: "Enter the 6-digit code from your email." };
  if (!user.resetOtpHash || !user.resetOtpExpiresAt) return { ok: false, error: generic };
  if (new Date(user.resetOtpExpiresAt).getTime() < Date.now()) return { ok: false, error: generic };
  if ((user.resetOtpAttempts || 0) >= OTP_MAX_ATTEMPTS) return { ok: false, error: generic };
  if (!codeMatches(user.resetOtpHash, user.email, clean, "reset")) {
    user.resetOtpAttempts = (user.resetOtpAttempts || 0) + 1;
    await user.save();
    return { ok: false, error: generic };
  }
  return { ok: true };
}
