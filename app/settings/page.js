"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import TopBar, { clearBrowserData } from "@/components/TopBar";
import Avatar from "@/components/Avatar";
import { validateAvatarUrl } from "@/lib/avatar";
import { useLang } from "@/components/Providers";
import { t } from "@/lib/i18n";
import { fetchAccount } from "@/lib/session";
import { bnDigits } from "@/lib/stats";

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

const TIMEZONES = ["Asia/Dhaka", "Asia/Kolkata", "Asia/Dubai", "Asia/Singapore", "Europe/London", "Europe/Berlin", "America/New_York", "America/Chicago", "America/Los_Angeles", "Australia/Sydney", "UTC"];
const REST_DAY_ORDER = [6, 0, 1, 2, 3, 4, 5];
const REST_DAY_LABELS = {
  bn: { 0: "রবি", 1: "সোম", 2: "মঙ্গল", 3: "বুধ", 4: "বৃহস্পতি", 5: "শুক্র", 6: "শনি" },
  en: { 0: "Sun", 1: "Mon", 2: "Tue", 3: "Wed", 4: "Thu", 5: "Fri", 6: "Sat" },
};
const DEFAULT_PREFS = { reminderEnabled: false, reminderTime: "20:00", weeklyReportEnabled: false, timezone: "Asia/Dhaka", restDays: [] };

export default function SettingsPage() {
  const router = useRouter();
  const { lang, theme, setTheme } = useLang();
  const bn = lang === "bn";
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
  const [prefs, setPrefs] = useState(DEFAULT_PREFS);
  const [shareEnabled, setShareEnabled] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [avatarInput, setAvatarInput] = useState("");
  const [avatarStatus, setAvatarStatus] = useState("idle"); // idle|checking|ok|bad

  async function load() {
    const { ok, data } = await fetchAccount();
    if (!ok || !data.user) { router.push("/login"); return; }
    setUser(data.user);
    setStats(data.stats);
    setName(data.user.name);
    setPrefs({ ...DEFAULT_PREFS, ...(data.user.preferences || {}), restDays: data.user.preferences?.restDays || [] });
    setShareEnabled(Boolean(data.user.shareEnabled));
    setAvatarInput(data.user.avatarUrl || data.user.avatar || "");
    setAvatarStatus(data.user.avatarUrl || data.user.avatar ? "ok" : "idle");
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

  function onAvatarInputChange(value) {
    setAvatarInput(value);
    const checked = validateAvatarUrl(value);
    if (!value.trim()) { setAvatarStatus("idle"); return; }
    setAvatarStatus(checked.ok ? "checking" : "bad");
  }

  async function saveAvatar(e) {
    e.preventDefault();
    const checked = validateAvatarUrl(avatarInput);
    if (!checked.ok) { flash(checked.error, true); return; }
    setBusy("avatar");
    const r = await fetch("/api/account", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ avatarUrl: checked.value }),
    }).catch(() => null);
    const data = r ? await r.json().catch(() => ({})) : {};
    setBusy("");
    if (!r || !r.ok) { flash(data.error || (bn ? "ছবি Save হয়নি। আবার চেষ্টা করুন।" : "Could not save the photo. Please try again."), true); return; }
    setUser(data.user);
    setAvatarInput(data.user.avatarUrl || "");
    setAvatarStatus(data.user.avatarUrl ? "ok" : "idle");
    window.dispatchEvent(new CustomEvent("goal-tracker-user-updated", { detail: data.user }));
    flash(checked.value ? t(lang, "photoSaved") : t(lang, "photoRemoved"));
  }

  async function removeAvatar() {
    setAvatarInput("");
    setAvatarStatus("idle");
    setBusy("avatar");
    const r = await fetch("/api/account", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ avatarUrl: "" }),
    }).catch(() => null);
    const data = r ? await r.json().catch(() => ({})) : {};
    setBusy("");
    if (!r || !r.ok) { flash(data.error || (bn ? "ছবি মোছা যায়নি। আবার চেষ্টা করুন।" : "Could not remove the photo. Please try again."), true); return; }
    setUser(data.user);
    window.dispatchEvent(new CustomEvent("goal-tracker-user-updated", { detail: data.user }));
    flash(t(lang, "photoRemoved"));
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
    flash(lang === "bn" ? "Password বদলে গেছে। অন্য Device-গুলো থেকে Logout হয়ে গেছে।" : data.message || "Password changed. Other devices have been logged out.");
  }

  async function savePreferences(e) {
    e.preventDefault();
    setBusy("prefs");
    const r = await fetch("/api/account", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ preferences: prefs }),
    }).catch(() => null);
    const data = r ? await r.json().catch(() => ({})) : {};
    setBusy("");
    if (!r || !r.ok) { flash(data.error || (bn ? "Preferences Save হয়নি। আবার চেষ্টা করুন।" : "Could not save preferences. Please try again."), true); return; }
    if (data.user) {
      setUser(data.user);
      setPrefs({ ...DEFAULT_PREFS, ...(data.user.preferences || prefs), restDays: data.user.preferences?.restDays || prefs.restDays });
    }
    flash(bn ? "Preferences Save হয়েছে।" : "Preferences saved.");
  }

  function toggleRestDay(day) {
    setPrefs((prev) => ({
      ...prev,
      restDays: prev.restDays.includes(day) ? prev.restDays.filter((d) => d !== day) : [...prev.restDays, day].sort((a, b) => a - b),
    }));
  }

  async function shareAction(action) {
    setBusy("share");
    setCopied(false);
    const r = await fetch("/api/share", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    }).catch(() => null);
    const data = r ? await r.json().catch(() => ({})) : {};
    setBusy("");
    if (!r || !r.ok) { flash(data.error || (bn ? "Share বদলানো যায়নি। আবার চেষ্টা করুন।" : "Could not update sharing. Please try again."), true); return; }
    setShareEnabled(Boolean(data.shareEnabled));
    if (data.shareEnabled && data.sharePath) {
      setShareUrl(`${window.location.origin}${data.sharePath.startsWith("/") ? "" : "/"}${data.sharePath}`);
      flash(bn ? "Share Link চালু হয়েছে। Link-টা Copy করে পাঠাতে পারেন।" : "Share link is on. Copy it and send it to anyone.");
    } else {
      setShareUrl("");
      flash(bn ? "Share বন্ধ হয়েছে। পুরোনো Link আর কাজ করবে না।" : "Sharing is off. The old link will no longer work.");
    }
  }

  async function copyShareUrl() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
    } catch {
      const input = document.getElementById("settings-share-url");
      if (input) { input.focus(); input.select(); }
    }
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
    clearBrowserData();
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
    <div className="summit-bg relative min-h-screen overflow-x-clip">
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
              <Avatar user={user} size={72} textClass="font-display text-3xl" ringClass="shadow-glow ring-4 ring-volt-400/50" />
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
                      {lang === "bn" ? "যোগ দিয়েছেন" : "Joined"} {bnDigits(new Date(user.createdAt).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB"), lang)}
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
                    <p className="display mt-1 text-2xl">{bnDigits(value, lang)}</p>
                    <p className="text-[10px] font-extrabold uppercase tracking-widest opacity-70">{label}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <div className="mt-5 grid items-start gap-5 lg:grid-cols-2">
            <section className="panel rounded-[2rem] p-6 sm:p-7">
              <h2 className="font-display text-lg font-black uppercase text-ink-900">👤 {lang === "bn" ? "Profile" : "Profile"}</h2>
              <form onSubmit={saveAvatar} className="mt-4 grid gap-4 rounded-3xl bg-ink-900/5 p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="relative shrink-0">
                    {avatarInput.trim() && avatarStatus !== "bad" ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={avatarInput.trim()}
                        alt=""
                        referrerPolicy="no-referrer"
                        onLoad={() => setAvatarStatus("ok")}
                        onError={() => setAvatarStatus("bad")}
                        className="h-20 w-20 rounded-full object-cover ring-4 ring-volt-400/60"
                      />
                    ) : (
                      <Avatar user={{ ...user, avatar: "", avatarUrl: "" }} size={80} textClass="font-display text-3xl" ringClass="ring-4 ring-volt-400/60" />
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-display text-base font-black uppercase text-ink-900">📷 {t(lang, "profilePhoto")}</span>
                    <span className="mt-1 block truncate text-sm font-bold text-ink-900/70">{user.name} · {user.role}</span>
                    <span className="block truncate text-xs font-semibold text-ink-900/55">{user.email}</span>
                  </span>
                </div>
                <div className="w-full">
                  <label htmlFor="settings-avatar-url" className="field-label">{t(lang, "photoLink")}</label>
                  <input
                    id="settings-avatar-url"
                    type="url"
                    inputMode="url"
                    autoComplete="off"
                    spellCheck={false}
                    placeholder={t(lang, "photoLinkPh")}
                    value={avatarInput}
                    onChange={(e) => onAvatarInputChange(e.target.value)}
                    className="field w-full"
                  />
                  <p className="mt-2 text-xs font-semibold leading-relaxed text-ink-900/65">{t(lang, "photoHelp")}</p>
                  <p className="mt-1.5 text-xs font-semibold leading-relaxed text-ink-900/65">{t(lang, "photoHow")}</p>
                  <p className="mt-1.5 text-xs font-semibold leading-relaxed text-ink-900/65">{t(lang, "photoGoogleNote")}</p>
                  {avatarStatus === "checking" && <p className="mt-2 text-sm font-bold text-ink-900/70">{t(lang, "photoChecking")}</p>}
                  {avatarStatus === "ok" && avatarInput.trim() && <p className="mt-2 text-sm font-bold text-emerald-700">{t(lang, "photoOk")}</p>}
                  {avatarStatus === "bad" && <p className="mt-2 text-sm font-bold text-red-700">{t(lang, "photoBad")}</p>}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="submit"
                    disabled={busy === "avatar" || avatarStatus === "checking" || avatarStatus === "bad" || avatarInput.trim() === (user.avatarUrl || user.avatar || "")}
                    className="grad-btn h-12 flex-1 rounded-full font-display text-sm font-black uppercase disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {busy === "avatar" ? "..." : t(lang, "photoSave")}
                  </button>
                  {(user.avatarUrl || user.avatar) && (
                    <button
                      type="button"
                      onClick={removeAvatar}
                      disabled={busy === "avatar"}
                      className="h-12 shrink-0 rounded-full border border-red-300 bg-red-500/10 px-5 font-display text-sm font-black uppercase text-red-700 transition hover:bg-red-500/20 disabled:opacity-50"
                    >
                      {t(lang, "photoRemove")}
                    </button>
                  )}
                </div>
              </form>
              <form onSubmit={saveName} className="mt-5 grid gap-4">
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
              {user.hasPassword && (
                <p className="mt-2 text-sm font-semibold text-ink-900/60">
                  {bn ? "Password বদলালে অন্য Device-গুলো থেকে Logout হয়ে যাবে। এই Device-এ Login থাকবে।" : "Changing your password logs out your other devices. This device stays logged in."}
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


          <div className="mt-5 grid items-start gap-5 lg:grid-cols-2">
            <section className="panel rounded-[2rem] p-6 sm:p-7">
              <h2 className="font-display text-lg font-black uppercase text-ink-900">🔔 {bn ? "Reminder ও Preferences" : "Reminders & preferences"}</h2>
              <form onSubmit={savePreferences} className="mt-4 grid gap-5">
                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-ink-900/5 px-4 py-3">
                  <span className="text-sm font-bold text-ink-900">{bn ? "প্রতিদিন Reminder" : "Daily reminder"}</span>
                  <input type="checkbox" checked={prefs.reminderEnabled} onChange={(e) => setPrefs({ ...prefs, reminderEnabled: e.target.checked })} className="h-5 w-5 shrink-0" />
                </label>
                <div className="w-full">
                  <label htmlFor="settings-reminder-time" className="field-label">{bn ? "Reminder-এর সময়" : "Reminder time"}</label>
                  <input id="settings-reminder-time" type="time" value={prefs.reminderTime || "20:00"} disabled={!prefs.reminderEnabled} onChange={(e) => setPrefs({ ...prefs, reminderTime: e.target.value })} className="field w-full disabled:opacity-50" />
                </div>
                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-ink-900/5 px-4 py-3">
                  <span className="text-sm font-bold text-ink-900">{bn ? "সাপ্তাহিক Report Email" : "Weekly report email"}</span>
                  <input type="checkbox" checked={prefs.weeklyReportEnabled} onChange={(e) => setPrefs({ ...prefs, weeklyReportEnabled: e.target.checked })} className="h-5 w-5 shrink-0" />
                </label>
                <div className="w-full">
                  <label htmlFor="settings-timezone" className="field-label">{bn ? "Timezone" : "Timezone"}</label>
                  <select id="settings-timezone" value={prefs.timezone || "Asia/Dhaka"} onChange={(e) => setPrefs({ ...prefs, timezone: e.target.value })} className="field w-full">
                    {(TIMEZONES.includes(prefs.timezone) ? TIMEZONES : [prefs.timezone, ...TIMEZONES]).filter(Boolean).map((tz) => (
                      <option key={tz} value={tz}>{tz}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <span className="field-label">{bn ? "সাপ্তাহিক ছুটির দিন" : "Weekly rest days"}</span>
                  <div className="flex flex-wrap gap-2">
                    {REST_DAY_ORDER.map((day) => {
                      const active = prefs.restDays.includes(day);
                      return (
                        <label key={day} className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-bold transition ${active ? "border-volt-500 bg-volt-400 text-ink-900" : "border-ink-900/20 bg-cream-50 text-ink-900 hover:border-ink-900"}`}>
                          <input type="checkbox" checked={active} onChange={() => toggleRestDay(day)} className="h-4 w-4" />
                          {REST_DAY_LABELS[bn ? "bn" : "en"][day]}
                        </label>
                      );
                    })}
                  </div>
                  <p className="mt-1.5 text-xs font-semibold text-ink-900/60">
                    {bn ? "ছুটির দিনে Streak ভাঙবে না।" : "Rest days will not break your streak."}
                  </p>
                </div>
                <button type="submit" disabled={busy === "prefs"} className="grad-btn h-12 w-full rounded-full font-display text-sm font-black uppercase disabled:opacity-50">
                  {busy === "prefs" ? "..." : bn ? "Preferences Save করুন" : "Save preferences"}
                </button>
              </form>
            </section>

            <div className="grid gap-5">
              <section className="panel rounded-[2rem] p-6 sm:p-7">
                <h2 className="font-display text-lg font-black uppercase text-ink-900">🌙 {bn ? "Dark Mode" : "Dark mode"}</h2>
                <p className="mt-1.5 text-sm text-ink-900/60">
                  {bn ? "রাতে চোখের জন্য আরামদায়ক। পছন্দ এই Browser-এ Save থাকে।" : "Easier on the eyes at night. Your choice is saved in this browser."}
                </p>
                <button type="button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-pressed={theme === "dark"} className="ghost-btn mt-4 w-full rounded-full py-3 font-display text-sm font-black uppercase">
                  {theme === "dark" ? (bn ? "☀ Light Mode চালু করুন" : "☀ Switch to light mode") : (bn ? "🌙 Dark Mode চালু করুন" : "🌙 Switch to dark mode")}
                </button>
                <Link href="/report" className="grad-btn mt-3 block w-full rounded-full py-3 text-center font-display text-sm font-black uppercase">
                  📊 {bn ? "মাসিক Report দেখুন" : "View monthly report"}
                </Link>
              </section>

              <section className="panel rounded-[2rem] p-6 sm:p-7">
                <h2 className="font-display text-lg font-black uppercase text-ink-900">🔗 {bn ? "অগ্রগতি Share করুন" : "Share your progress"}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-900/60">
                  {bn
                    ? "Share Link থাকলে যে কেউ আপনার Goal, Streak আর কাজের ঘণ্টা দেখতে পারবে। Note, Diary আর Email কখনো Share হবে না।"
                    : "With a share link, anyone can see your goals, streaks and hours. Notes, diary entries and your email are never shared."}
                </p>
                {shareEnabled && shareUrl && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <input id="settings-share-url" type="text" readOnly value={shareUrl} onFocus={(e) => e.target.select()} className="field min-w-0 flex-1" aria-label={bn ? "Share Link" : "Share link"} />
                    <button type="button" onClick={copyShareUrl} className="grad-btn shrink-0 rounded-full px-5 py-3 text-sm font-black uppercase">
                      {copied ? (bn ? "Copy হয়েছে ✓" : "Copied ✓") : (bn ? "Copy করুন" : "Copy")}
                    </button>
                  </div>
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                  {!shareEnabled ? (
                    <button type="button" disabled={busy === "share"} onClick={() => shareAction("enable")} className="grad-btn rounded-full px-6 py-3 font-display text-sm font-black uppercase disabled:opacity-50">
                      {busy === "share" ? "..." : bn ? "Share Link চালু করুন" : "Turn on share link"}
                    </button>
                  ) : (
                    <>
                      {!shareUrl && (
                        <button type="button" disabled={busy === "share"} onClick={() => shareAction("enable")} className="grad-btn rounded-full px-6 py-3 font-display text-sm font-black uppercase disabled:opacity-50">
                          {busy === "share" ? "..." : bn ? "নতুন Share Link বানান" : "Create a new share link"}
                        </button>
                      )}
                      <button type="button" disabled={busy === "share"} onClick={() => shareAction("disable")} className="rounded-full border border-red-300 bg-red-500/10 px-6 py-3 font-display text-sm font-black uppercase text-red-700 transition hover:bg-red-500/20 disabled:opacity-50">
                        {busy === "share" ? "..." : bn ? "Share বন্ধ করুন" : "Turn off sharing"}
                      </button>
                    </>
                  )}
                </div>
                {shareEnabled && (
                  <p className="mt-3 text-xs font-bold text-ink-900/60">
                    {bn ? "Share এখন চালু আছে। বন্ধ করলেই পুরোনো Link কাজ করা থামিয়ে দেবে।" : "Sharing is currently on. Turning it off stops the old link from working."}
                  </p>
                )}
              </section>
            </div>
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
