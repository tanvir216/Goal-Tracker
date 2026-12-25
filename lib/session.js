export async function fetchMe() {
  const delays = [0, 700, 1500, 3000];
  for (const delay of delays) {
    if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
    try {
      const response = await fetch("/api/auth/me", { cache: "no-store" });
      if (response.status === 503) continue;
      const data = await response.json().catch(() => ({}));
      return data.user || null;
    } catch {}
  }
  return null;
}

export async function fetchAccount() {
  const delays = [0, 700, 1500, 3000];
  for (const delay of delays) {
    if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
    try {
      const response = await fetch("/api/account", { cache: "no-store" });
      if (response.status >= 500) continue;
      const data = await response.json().catch(() => ({}));
      return { ok: response.ok, data };
    } catch {}
  }
  return { ok: false, data: {} };
}
