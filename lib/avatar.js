// Profile photo is a LINK only. Nothing is uploaded or stored as a file,
// so it costs no storage. This validator is shared by the browser (instant
// feedback while pasting) and the server (the real check before saving).
// The server never fetches the URL, so there is no SSRF surface.

export const AVATAR_MAX_LENGTH = 2048;

export function validateAvatarUrl(raw) {
  if (raw === undefined || raw === null) return { ok: true, value: "" };
  if (typeof raw !== "string") return { ok: false, error: "Photo link is not valid." };
  const value = raw.trim();
  if (!value) return { ok: true, value: "" };
  if (value.length > AVATAR_MAX_LENGTH) {
    return { ok: false, error: "Photo link is too long. Please paste a shorter direct image link." };
  }
  if (/\s/.test(value)) {
    return { ok: false, error: "Photo link has spaces in it. Copy the full link again." };
  }
  let url;
  try {
    url = new URL(value);
  } catch {
    return { ok: false, error: "That does not look like a link. Paste the full image link starting with https://" };
  }
  if (url.protocol !== "https:") {
    return { ok: false, error: "Photo link must start with https:// (secure link only)." };
  }
  if (url.username || url.password) {
    return { ok: false, error: "Photo link is not valid." };
  }
  if (!url.hostname || (!url.hostname.includes(".") && url.hostname !== "localhost")) {
    return { ok: false, error: "Photo link is not valid." };
  }
  return { ok: true, value: url.toString() };
}

export function avatarInitial(name, email) {
  return (String(name || email || "?").trim().charAt(0) || "?").toUpperCase();
}
