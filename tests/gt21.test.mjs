import test from "node:test";
import assert from "node:assert/strict";
import { daysLeft } from "../lib/stats.js";
import { rateLimitFailureResult } from "../lib/ratelimit-policy.js";

test("countdown counts calendar days exactly", () => {
  assert.equal(daysLeft({ endDate: "2026-12-28" }, "2026-12-28"), 0);
  assert.equal(daysLeft({ endDate: "2026-12-29" }, "2026-12-28"), 1);
  assert.equal(daysLeft({ endDate: "2026-12-27" }, "2026-12-28"), -1);
  assert.equal(daysLeft({ endDate: "2027-06-10" }, "2026-12-28"), 164);
  assert.equal(daysLeft({}, "2026-12-28"), null);
});

test("auth rate limit fails closed when the database check fails", () => {
  for (const action of ["login", "signup", "verify-otp", "resend-otp", "forgot-password", "reset-password", "google-login"]) {
    const result = rateLimitFailureResult(action, 5);
    assert.equal(result.ok, false, action);
    assert.equal(result.unavailable, true, action);
  }
});

test("non-auth rate limit still fails open so normal use is not blocked", () => {
  const result = rateLimitFailureResult("goal-create", 30);
  assert.equal(result.ok, true);
});
