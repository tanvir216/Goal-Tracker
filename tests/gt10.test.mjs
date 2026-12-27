import test from "node:test";
import assert from "node:assert/strict";
import { hasCompletedEmailCode, markEmailCodeVerified } from "../lib/otp.js";

test("hasCompletedEmailCode is false until the code is done once", () => {
  assert.equal(hasCompletedEmailCode({}), false);
  assert.equal(hasCompletedEmailCode({ emailVerified: true }), false);
  assert.equal(hasCompletedEmailCode({ emailCodeVerifiedAt: new Date() }), true);
  assert.equal(hasCompletedEmailCode(null), false);
});

test("markEmailCodeVerified sets verified and keeps the first time", () => {
  const user = { emailVerified: false };
  markEmailCodeVerified(user);
  assert.equal(user.emailVerified, true);
  assert.ok(user.emailCodeVerifiedAt instanceof Date);
  const first = user.emailCodeVerifiedAt;
  markEmailCodeVerified(user);
  assert.equal(user.emailCodeVerifiedAt, first);
});
