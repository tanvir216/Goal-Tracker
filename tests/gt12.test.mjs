import test from "node:test";
import assert from "node:assert/strict";
import { validateAvatarUrl, avatarInitial, AVATAR_MAX_LENGTH } from "../lib/avatar.js";

test("empty link means no photo / remove photo", () => {
  assert.deepEqual(validateAvatarUrl(""), { ok: true, value: "" });
  assert.deepEqual(validateAvatarUrl("   "), { ok: true, value: "" });
  assert.deepEqual(validateAvatarUrl(null), { ok: true, value: "" });
  assert.deepEqual(validateAvatarUrl(undefined), { ok: true, value: "" });
});

test("valid https image links are accepted and trimmed", () => {
  const r = validateAvatarUrl("  https://i.ibb.co/abc123/photo.jpg  ");
  assert.equal(r.ok, true);
  assert.equal(r.value, "https://i.ibb.co/abc123/photo.jpg");
  assert.equal(validateAvatarUrl("https://lh3.googleusercontent.com/a/xyz=s96-c").ok, true);
});

test("dangerous or non-https links are refused", () => {
  for (const bad of [
    "javascript:alert(1)",
    "data:image/png;base64,iVBORw0KGgo=",
    "blob:https://example.com/123",
    "http://example.com/photo.jpg",
    "//example.com/photo.jpg",
    "example.com/photo.jpg",
    "not a link",
    "https://user:pass@example.com/photo.jpg",
    "https://nodot/photo.jpg",
    12345,
    {},
  ]) {
    assert.equal(validateAvatarUrl(bad).ok, false, String(bad));
  }
});

test("overlong links are refused", () => {
  const long = "https://example.com/" + "a".repeat(AVATAR_MAX_LENGTH);
  assert.equal(validateAvatarUrl(long).ok, false);
});

test("avatarInitial falls back sensibly", () => {
  assert.equal(avatarInitial("Tanvir", "x@y.com"), "T");
  assert.equal(avatarInitial("", "mizan@example.com"), "M");
  assert.equal(avatarInitial("", ""), "?");
});
