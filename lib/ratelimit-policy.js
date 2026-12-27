const FAIL_CLOSED_ACTIONS = new Set([
  "login", "login-ip", "signup", "signup-ip", "verify-otp", "resend-otp", "resend-otp-ip",
  "forgot-password", "forgot-password-ip", "reset-password", "google-login", "google-login-ip",
]);

export function rateLimitFailureResult(action, limit) {
  if (FAIL_CLOSED_ACTIONS.has(action)) {
    return { ok: false, retryAfter: 60, remaining: 0, unavailable: true };
  }
  return { ok: true, retryAfter: 0, remaining: limit };
}

