// Session cache: page বদলালে প্রতিবার server-এর জন্য অপেক্ষা নয়।
// Cached user সঙ্গে সঙ্গে ফেরত যায়, পেছনে refresh হয়।
const ME_KEY = "goal-tracker-me";
const FRESH_MS = 60 * 1000;
let meCache = null; // { user, at }
let mePromise = null;
let accountCache = null; // { value, at }
let accountPromise = null;

function readStoredMe() {
  try {
    const raw = sessionStorage.getItem(ME_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.user && parsed.at) return parsed;
  } catch {}
  return null;
}
function storeMe(user) {
  meCache = { user, at: Date.now() };
  try {
    if (user) sessionStorage.setItem(ME_KEY, JSON.stringify(meCache));
    else sessionStorage.removeItem(ME_KEY);
  } catch {}
}
export function peekMe() {
  if (!meCache) meCache = readStoredMe();
  return meCache?.user || null;
}
export function clearSessionCache() {
  meCache = null;
  accountCache = null;
  try { sessionStorage.removeItem(ME_KEY); } catch {}
}

async function fetchWithRetry(url) {
  const delays = [0, 400, 1200];
  for (const delay of delays) {
    if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
    try {
      const response = await fetch(url, { cache: "no-store" });
      if (response.status >= 500) continue;
      const data = await response.json().catch(() => ({}));
      return { ok: response.ok, status: response.status, data };
    } catch {}
  }
  return null;
}

function refreshMe() {
  if (!mePromise) {
    mePromise = fetchWithRetry("/api/auth/me")
      .then((result) => {
        if (!result) return peekMe();
        const user = result.data.user || null;
        storeMe(user);
        return user;
      })
      .finally(() => { mePromise = null; });
  }
  return mePromise;
}

export async function fetchMe() {
  const cached = peekMe();
  if (cached && meCache && Date.now() - meCache.at < FRESH_MS) {
    if (Date.now() - meCache.at > 15 * 1000) refreshMe().catch(() => {});
    return cached;
  }
  return refreshMe();
}

export async function fetchAccount() {
  if (accountCache && Date.now() - accountCache.at < FRESH_MS) {
    return accountCache.value;
  }
  if (!accountPromise) {
    accountPromise = fetchWithRetry("/api/account")
      .then((result) => {
        if (!result) return accountCache?.value || { ok: false, data: {} };
        const value = { ok: result.ok, data: result.data };
        if (value.ok) {
          accountCache = { value, at: Date.now() };
          if (value.data.user) storeMe(value.data.user);
        }
        return value;
      })
      .finally(() => { accountPromise = null; });
  }
  return accountPromise;
}
