import crypto from "crypto";
import { isMailConfigured, sendOtpEmail } from "./mailer";

export const OTP_TTL_MS = 10 * 60 * 1000;
export const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;

export function isEmailVerified(user) {
  return user.emailVerified !== false;
}

export function verificationRequired(user) {
  return isMailConfigured() && !isEmailVerified(user);
}

function hashCode(email, code) {
  const pepper = process.env.JWT_SECRET || "goal-tracker-otp";
  return crypto.createHash("sha256").update(`${email}:${code}:${pepper}`).digest("hex");
}

export function resendWaitSeconds(user) {
  if (!user.otpSentAt) return 0;
  const elapsed = Date.now() - new Date(user.otpSentAt).getTime();
  return Math.max(0, Math.ceil((OTP_RESEND_COOLDOWN_MS - elapsed) / 1000));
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
  const expected = Buffer.from(user.otpHash);
  const actual = Buffer.from(hashCode(user.email, clean));
  const match = expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
  if (!match) {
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
  user.emailVerified = true;
  user.otpHash = "";
  user.otpExpiresAt = null;
  user.otpAttempts = 0;
  user.otpSentAt = null;
  await user.save();
  return { ok: true };
}
