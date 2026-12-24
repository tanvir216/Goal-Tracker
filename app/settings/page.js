"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import TopBar from "@/components/TopBar";
import { useLang } from "@/components/Providers";
import { t } from "@/lib/i18n";

function EyeIcon({ open }) {
  if (open) {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    );
  }
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.5 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
      <path d="M6.61 6.61A13.53 13.53 0 0 0 2 12s3.5 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
      <line x1="2" x2="22" y1="2" y2="22" />
    </svg>
  );
}

function PasswordField({ id, label, value, onChange, autoComplete }) {
  const [show, setShow] = useState(false);
  return (
    <div className="w-full">
      <label htmlFor={id} className="field-label">{label}</label>
      <div className="relative w-full">
        <input
          id={id}
          type={show ? "text" : "password"}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="field w-full pr-12"
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          aria-label={show ? "Hide password" : "Show password"}
          title={show ? "Hide password" : "Show password"}
          className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-ink-900/60 transition hover:bg-volt-400/25 hover:text-ember-500 focus:outline-none focus:ring-2 focus:ring-volt-400"
        >
          <EyeIcon open={show} />
        </button>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const { lang } = useLang();
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState(null);
  const [name, setName] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  async function load() {
    const r = await fetch("/api/account");
    const data = await r.json().catch(() => ({}));
    if (!r.ok || !data.user) { router.push("/login"); return; }
    setUser(data.user);
    setStats(data.stats);
    setName(data.user.name);
  }
  useEffect(() => { load(); }, []);

  function flash(text, isError = false) {
    setMsg(isError ? "" : text);
    setError(isError ? text : "");
  }

  async function saveName(e) {
    e.preventDefault();
    setBusy("name");
    const r = await fetch("/api/account", {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }),
    });
    const data = await r.json().catch(() => ({}));
    setBusy("");
    if (!r.ok) { flash(data.error || "Failed.", true); return; }
    setUser(data.user);
    flash(lang === "bn" ? "নাম Save হয়েছে।" : "Name saved.");
  }

  async function changePassword(e) {
    e.preventDefault();
    setBusy("password");
    const r = await fetch("/api/account/password", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await r.json().catch(() => ({}));
    setBusy("");
    if (!r.ok) { flash(data.error || "Failed.", true); return; }
    setCurrentPassword("");
    setNewPassword("");
    setUser((u) => ({ ...u, hasPassword: true }));
    flash(lang === "bn" ? "Password বদলে গেছে।" : data.message || "Password changed.");
  }

  async function exportData() {
    const data = await fetch("/api/backup").then((r) => r.json());
    const blob = new Blob([JSON.stringify({ ...data, user: { name: user.name, email: user.email } }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `goal-tracker-my-data-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    flash(lang === "bn" ? "আপনার Data Download হয়েছে।" : "Your data was downloaded.");
  }

  async function deleteAccount(e) {
    e.preventDefault();
    const sure = confirm(lang === "bn"
      ? "সত্যিই Account মুছে ফেলবেন? আপনার সব Goal আর Data চিরদিনের জন্য মুছে যাবে।"
      : "Really delete your account? All your goals and data will be deleted forever.");
    if (!sure) return;
    setBusy("delete");
    const r = await fetch("/api/account", {
      method: "DELETE", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: deletePassword, confirm: deleteConfirm }),
    });
    const data = await r.json().catch(() => ({}));
    setBusy("");
    if (!r.ok) { flash(data.error || "Failed.", true); return; }
    try {
      Object.keys(localStorage)
        .filter((k) => k.startsWith("goal-tracker-cache-") || k.startsWith("goal-note-"))
        .forEach((k) => localStorage.removeItem(k));
    } catch {}
    router.push("/");
    router.refresh();
  }

  if (!user) {
    return (
      <div className="summit-bg grid min-h-screen place-items-center">
        <p className="font-display text-lg font-black uppercase tracking-widest text-ember-500">Loading…</p>
      </div>
    );
  }

  return (
    <div className="summit-bg relative min-h-screen overflow-hidden">
      <div className="relative">
        <TopBar user={user} />
        <main className="mx-auto w-full max-w-5xl px-4 pb-14 pt-8 sm:px-6">
          <span className="kicker">⚙️ {lang === "bn" ? "আপনার Account" : "Your account"}</span>
          <h1 className="headline mt-3 text-4xl text-ink-900 sm:text-6xl">
            {lang === "bn" ? <>আমার <span className="text-ember-500">Settings</span></> : <>My <span className="text-ember-500">settings</span></>}
          </h1>

          {msg && <p className="mt-5 rounded-2xl border border-volt-500/60 bg-volt-400/25 px-4 py-3 font-bold text-ink-900/60">{msg}</p>}
          {error && <p className="mt-5 rounded-2xl border border-red-300 bg-red-500/15 px-4 py-3 font-bold text-red-700">{error}</p>}

          <section className="pitch-art mt-7 rounded-[2rem] p-6 text-white sm:p-8">
            <div className="relative flex flex-wrap items-center gap-4">
              <span className="grid h-16 w-16 shrink-0 place-items-center rounded-3xl bg-gradient-to-br from-volt-400 to-volt-500 font-display text-2xl font-black text-ink-900 shadow-glow">
                {(user.name || user.email || "?").slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="display truncate text-2xl text-white">{user.name}</p>
                <p className="truncate text-sm text-cream-100/70">{user.email}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <span className={`rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-wider ${user.role === "admin" ? "bg-volt-400 text-ink-900" : "bg-white/10 text-cream-100/85"}`}>{user.role}</span>
                  <span className="rounded-full border border-white/20 bg-white/5 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-cream-100/80">
                    {user.provider === "google" ? "Google" : "Email"}
                  </span>
                  {user.createdAt && (
                    <span className="rounded-full border border-white/20 bg-white/5 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-cream-100/80">
                      {lang === "bn" ? "যোগ দিয়েছেন" : "Joined"} {new Date(user.createdAt).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB")}
                    </span>
                  )}
                </div>
              </div>
              <Link href="/dashboard" className="grad-btn ml-auto rounded-full px-5 py-2.5 text-sm font-extrabold uppercase tracking-wide">
                ← {t(lang, "goals")}
              </Link>
            </div>
            {stats && (
              <div className="relative mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
                {[
                  ["🎯", lang === "bn" ? "মোট Goal" : "Goals", stats.goalCount],
                  ["⏱️", lang === "bn" ? "মোট কাজ" : "Total hours", `${stats.totalHours}h`],
                  ["🔥", lang === "bn" ? "এই সপ্তাহে" : "This week", `${stats.hoursThisWeek}h`],
                  ["📅", lang === "bn" ? "সক্রিয় দিন" : "Active days", stats.activeDays],
                ].map(([icon, label, value], i) => (
                  <div key={label} className={`rounded-3xl p-4 text-center ${["bg-volt-400 text-ink-900", "bg-cream-50 text-ink-900", "bg-ember-500 text-white", "bg-white/10 text-white"][i % 4]}`}>
                    <p className="text-xl">{icon}</p>
                    <p className="display mt-1 text-2xl">{value}</p>
                    <p className="text-[10px] font-extrabold uppercase tracking-widest opacity-70">{label}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <div className="mt-5 grid items-start gap-5 lg:grid-cols-2">
            <section className="panel rounded-[2rem] p-6 sm:p-7">
              <h2 className="font-display text-lg font-black uppercase text-ink-900">👤 {lang === "bn" ? "Profile" : "Profile"}</h2>
              <form onSubmit={saveName} className="mt-4 grid gap-4">
                <div className="w-full">
                  <label htmlFor="settings-name" className="field-label">{t(lang, "name")}</label>
                  <input id="settings-name" type="text" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} className="field w-full" />
                </div>
                <div className="w-full">
                  <span className="field-label">{t(lang, "email")}</span>
                  <input type="email" value={user.email} disabled className="field w-full opacity-60" />
                  <p className="mt-1.5 text-xs font-semibold text-ink-900/60">
                    {lang === "bn" ? "Email বদলানো যাবে না, এটা দিয়েই Login হয়।" : "Email cannot be changed, it is your login ID."}
                  </p>
                </div>
                <button type="submit" disabled={busy === "name"} className="grad-btn h-12 w-full rounded-full font-display text-sm font-black uppercase disabled:opacity-50">
                  {busy === "name" ? "..." : lang === "bn" ? "নাম Save করুন" : "Save name"}
                </button>
              </form>
              <div className="mt-6 border-t border-ink-900/10 pt-5">
                <h3 className="font-display text-sm font-black uppercase tracking-widest text-ink-900">💾 {lang === "bn" ? "আমার Data" : "My data"}</h3>
                <p className="mt-1.5 text-sm text-ink-900/60">
                  {lang === "bn" ? "আপনার সব Goal আর অগ্রগতি JSON File হিসেবে Download করুন।" : "Download all your goals and progress as a JSON file."}
                </p>
                <button onClick={exportData} className="ghost-btn mt-3 w-full rounded-full py-3 font-display text-sm font-black uppercase">
                  {t(lang, "download")} JSON
                </button>
              </div>
            </section>

            <section className="panel rounded-[2rem] p-6 sm:p-7">
              <h2 className="font-display text-lg font-black uppercase text-ink-900">
                🔐 {user.hasPassword ? (lang === "bn" ? "Password বদলান" : "Change password") : (lang === "bn" ? "Password বসান" : "Set a password")}
              </h2>
              {!user.hasPassword && (
                <p className="mt-2 rounded-2xl border border-volt-500/60 bg-volt-400/25 px-4 py-3 text-sm font-semibold text-ink-800">
                  {lang === "bn"
                    ? "আপনি Google দিয়ে Login করেছেন, তাই এখনো Password নেই। এখানে Password বসালে Email + Password দিয়েও Login করতে পারবেন।"
                    : "You signed in with Google, so you have no password yet. Set one here to also log in with email and password."}
                </p>
              )}
              <form onSubmit={changePassword} className="mt-4 grid gap-4">
                {user.hasPassword && (
                  <PasswordField
                    id="settings-current-password"
                    label={lang === "bn" ? "বর্তমান Password" : "Current password"}
                    value={currentPassword}
                    onChange={setCurrentPassword}
                    autoComplete="current-password"
                  />
                )}
                <PasswordField
                  id="settings-new-password"
                  label={lang === "bn" ? "নতুন Password (কমপক্ষে ৬ অক্ষর)" : "New password (at least 6 characters)"}
                  value={newPassword}
                  onChange={setNewPassword}
                  autoComplete="new-password"
                />
                <button type="submit" disabled={busy === "password" || newPassword.length < 6} className="grad-btn h-12 w-full rounded-full font-display text-sm font-black uppercase disabled:cursor-not-allowed disabled:opacity-50">
                  {busy === "password" ? "..." : user.hasPassword ? (lang === "bn" ? "Password বদলান" : "Change password") : (lang === "bn" ? "Password বসান" : "Set password")}
                </button>
              </form>
            </section>
          </div>

          <section className="mt-5 rounded-[2rem] border border-red-200 bg-red-50 p-6 sm:p-7">
            <h2 className="font-display text-lg font-black uppercase text-red-700">⚠️ {lang === "bn" ? "Danger Zone" : "Danger zone"}</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-red-800/80">
              {lang === "bn"
                ? "Account মুছলে আপনার সব Goal, অগ্রগতি আর Data চিরদিনের জন্য মুছে যাবে। এটা ফেরানো যাবে না। মুছার আগে উপরে থেকে Data Download করে রাখুন।"
                : "Deleting your account permanently removes all your goals, progress and data. This cannot be undone. Download your data above first."}
            </p>
            <form onSubmit={deleteAccount} className="mt-4 grid max-w-xl gap-4">
              {user.hasPassword ? (
                <PasswordField
                  id="settings-delete-password"
                  label={lang === "bn" ? "নিশ্চিত করতে আপনার Password দিন" : "Enter your password to confirm"}
                  value={deletePassword}
                  onChange={setDeletePassword}
                  autoComplete="current-password"
                />
              ) : (
                <div className="w-full">
                  <label htmlFor="settings-delete-confirm" className="field-label">
                    {lang === "bn" ? "নিশ্চিত করতে DELETE লিখুন" : "Type DELETE to confirm"}
                  </label>
                  <input
                    id="settings-delete-confirm"
                    type="text"
                    value={deleteConfirm}
                    onChange={(e) => setDeleteConfirm(e.target.value)}
                    placeholder="DELETE"
                    className="field w-full"
                  />
                </div>
              )}
              <button
                type="submit"
                disabled={busy === "delete" || (user.hasPassword ? !deletePassword : deleteConfirm !== "DELETE")}
                className="h-12 w-full rounded-xl bg-red-600 font-display text-sm font-black uppercase text-white shadow-lg shadow-red-600/30 transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto sm:px-8"
              >
                {busy === "delete" ? "..." : lang === "bn" ? "আমার Account মুছে ফেলুন" : "Delete my account"}
              </button>
            </form>
          </section>
        </main>
      </div>
    </div>
  );
}
