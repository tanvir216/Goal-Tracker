"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import TopBar, { clearBrowserData } from "@/components/TopBar";
import Avatar from "@/components/Avatar";
import { validateAvatarUrl } from "@/lib/avatar";
import { useLang } from "@/components/Providers";
import { t } from "@/lib/i18n";
import { fetchAccount, clearSessionCache } from "@/lib/session";
import { bnDigits, fmtHours, daysLeft } from "@/lib/stats";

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
  const [section, setSection] = useState("productivity");
  useEffect(() => {
    try {
      const wanted = new URLSearchParams(window.location.search).get("section");
      if (wanted) setSection(wanted);
    } catch {}
  }, []);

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


  async function logout() {
    let pending = 0;
    try {
      for (const key of Object.keys(localStorage)) {
        if (!key.startsWith("goal-tracker-queue-")) continue;
        const queue = JSON.parse(localStorage.getItem(key) || "[]");
        if (Array.isArray(queue)) pending += queue.length;
      }
    } catch {}
    if (pending > 0) {
      const msg = bn
        ? "কিছু কাজ এখনো server-এ save হয়নি (offline-এ জমে আছে)। Logout করলে সেগুলো হারিয়ে যাবে। তবু logout করবেন?"
        : "Some work has not saved to the server yet (waiting offline). Logging out will lose it. Log out anyway?";
      if (!window.confirm(msg)) return;
    }
    clearBrowserData();
    try { await fetch("/api/auth/logout", { method: "POST" }); } catch {}
    clearSessionCache();
    router.push("/login");
    router.refresh();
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
        <p className="font-display text-lg font-bold tracking-widest text-ember-500">Loading…</p>
      </div>
    );
  }

  return (
    <div className="summit-bg relative min-h-screen overflow-x-clip">
      <div className="relative">
        <TopBar user={user} />
        <main className="mx-auto w-full max-w-5xl px-4 pb-14 pt-8 sm:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <Avatar user={user} size={48} textClass="font-display text-xl" ringClass="ring-2 ring-volt-400/60" />
            <div className="min-w-0">
              <h1 className="headline text-2xl text-ink-900 sm:text-3xl">{lang === "bn" ? "আমার Settings" : "My settings"}</h1>
              <p className="truncate text-sm font-semibold text-ink-900/60">{user.name} · {user.email} · {user.role}</p>
            </div>
            <Link href="/dashboard" className="grad-btn ml-auto rounded-full px-4 py-2 text-sm font-bold">← {t(lang, "goals")}</Link>
          </div>

          {msg && <p className="mt-4 rounded-2xl border border-volt-500/60 bg-volt-400/25 px-4 py-3 font-bold text-ink-900/60">{msg}</p>}
          {error && <p className="mt-4 rounded-2xl border border-red-300 bg-red-500/15 px-4 py-3 font-bold text-red-700">{error}</p>}

          <div className="mt-5 grid items-start gap-5 lg:grid-cols-[280px_1fr]">
            <nav aria-label={lang === "bn" ? "Settings অংশ" : "Settings sections"} className="sticky top-[72px] z-30 flex gap-2 overflow-x-auto rounded-3xl bg-cream-100/90 p-1 pb-1 backdrop-blur lg:top-24 lg:grid lg:overflow-visible lg:bg-transparent lg:p-0">
              {[
                ["productivity", "📈", lang === "bn" ? "Productivity" : "Productivity", lang === "bn" ? "মোট কাজ, এই সপ্তাহ, সক্রিয় দিন" : "Total work, this week, active days"],
                ["charts", "📊", lang === "bn" ? "Graph / Chart" : "Graph / Chart", lang === "bn" ? "Bar graph ও pie chart" : "Bar graph and pie chart"],
                ["countdown", "⏳", "Countdown", lang === "bn" ? "Exam / Goal deadline কত দিন বাকি" : "Days left to exam / goal deadline"],
                ["profile", "👤", "Profile", lang === "bn" ? "ছবি (link) ও নাম বদল" : "Photo (link) and name"],
                ["password", "🔐", "Password", lang === "bn" ? "Password বদলান / বসান" : "Change / set password"],
                ["prefs", "🔔", lang === "bn" ? "Reminder ও অন্যান্য" : "Reminders & more", lang === "bn" ? "Reminder, dark mode, share" : "Reminder, dark mode, share"],
                ["danger", "⚠️", lang === "bn" ? "Account Delete" : "Delete account", lang === "bn" ? "Account মুছে ফেলা" : "Delete your account"],
              ].map(([key, icon, label, desc]) => (
                <button key={key} type="button" onClick={() => setSection(key)} aria-pressed={section === key}
                  className={`shrink-0 rounded-2xl border px-4 py-3 text-left transition lg:w-full ${section === key ? "border-volt-500 bg-volt-400 text-white" : "panel text-ink-900 hover:border-volt-500/60"}`}>
                  <span className="block font-display text-sm font-bold">{icon} {label}</span>
                  <span className={`mt-0.5 hidden text-xs font-semibold lg:block ${section === key ? "text-white/85" : "text-ink-900/55"}`}>{desc}</span>
                </button>
              ))}
            </nav>
            <div className="min-w-0">
              {section === "productivity" && (
                <section className="panel rounded-3xl p-5 sm:p-7">
                  <h2 className="font-display text-lg font-bold text-ink-900">📈 Productivity</h2>
                  {stats ? (<>
                    <div className="mt-4 grid grid-cols-2 gap-3">
                      {[
                        ["🎯", lang === "bn" ? "মোট Goal" : "Goals", bnDigits(stats.goalCount, lang)],
                        ["⏱️", lang === "bn" ? "মোট কাজ" : "Total work", fmtHours(Math.round((stats.totalHours || 0) * 60), lang)],
                        ["🔥", lang === "bn" ? "এই সপ্তাহে" : "This week", fmtHours(Math.round((stats.hoursThisWeek || 0) * 60), lang)],
                        ["📅", lang === "bn" ? "সক্রিয় দিন" : "Active days", bnDigits(stats.activeDays, lang)],
                      ].map(([icon, label, value]) => (
                        <div key={label} className="done-task rounded-3xl p-4 text-center">
                          <p className="text-xl">{icon}</p>
                          <p className="display mt-1 text-xl text-ink-900">{value}</p>
                          <p className="text-[10px] font-bold uppercase tracking-widest text-ink-900/60">{label}</p>
                        </div>
                      ))}
                    </div>
                    <div className="mt-5 grid gap-2">
                      {(stats.goals || []).filter((g) => !g.archived).map((g) => (
                        <div key={g.id} className="flex flex-wrap items-center gap-2 rounded-2xl border border-ink-900/10 px-4 py-3">
                          <span>{g.icon}</span><span className="min-w-0 flex-1 truncate font-bold text-ink-900">{g.title}</span>
                          <span className="text-sm font-bold text-ink-900/60">{fmtHours(g.totalMinutes, lang)}</span>
                          <span className="rounded-full bg-volt-400 px-2.5 py-0.5 text-xs font-bold text-white">{bnDigits(g.progress, lang)}%</span>
                        </div>
                      ))}
                      {!(stats.goals || []).length && <p className="rounded-2xl bg-ink-900/5 px-4 py-6 text-center font-semibold text-ink-900/60">{lang === "bn" ? "এখনো কোনো Goal নেই — Dashboard থেকে প্রথম Goal বানান।" : "No goals yet — create your first goal from the dashboard."}</p>}
                    </div>
                  </>) : <p className="mt-4 font-semibold text-ink-900/60">Loading…</p>}
                </section>
              )}
              {section === "charts" && (
                <section className="panel rounded-3xl p-5 sm:p-7">
                  <h2 className="font-display text-lg font-bold text-ink-900">📊 Graph / Chart</h2>
                  {stats && (stats.goals || []).some((g) => g.totalMinutes > 0) ? (<>
                    <h3 className="mt-5 font-display text-sm font-bold text-ink-900">{lang === "bn" ? "সপ্তাহের দিন অনুযায়ী কাজ" : "Work by weekday"}</h3>
                    <div className="mt-3 flex h-40 items-end gap-2">
                      {(stats.weekdayMinutes || []).map((m, i) => {
                        const max = Math.max(1, ...(stats.weekdayMinutes || []));
                        return (
                          <div key={i} className="flex flex-1 flex-col items-center gap-1">
                            <span className="text-[10px] font-bold text-ink-900/60">{fmtHours(m, lang)}</span>
                            <div className="w-full rounded-t-xl bg-volt-400" style={{ height: `${Math.max(4, (m / max) * 110)}px` }} />
                            <span className="text-[11px] font-bold text-ink-900/60">{REST_DAY_LABELS[lang][i]}</span>
                          </div>
                        );
                      })}
                    </div>
                    <h3 className="mt-7 font-display text-sm font-bold text-ink-900">{lang === "bn" ? "Goal অনুযায়ী সময়ের ভাগ" : "Time share by goal"}</h3>
                    <div className="mt-3 flex flex-wrap items-center gap-5">
                      {(() => {
                        const colors = ["#0B362A", "#DDF491", "#C25E1E", "#DDF491", "#8A5A2B", "#C4A582"];
                        const list = (stats.goals || []).filter((g) => g.totalMinutes > 0);
                        const total = list.reduce((a, g) => a + g.totalMinutes, 0) || 1;
                        let acc = 0;
                        const stops = list.map((g, i) => { const from = (acc / total) * 360; acc += g.totalMinutes; const to = (acc / total) * 360; return `${colors[i % colors.length]} ${from}deg ${to}deg`; }).join(", ");
                        return (<>
                          <div role="img" aria-label={lang === "bn" ? "Goal অনুযায়ী সময়ের pie chart" : "Pie chart of time by goal"} className="h-40 w-40 shrink-0 rounded-full" style={{ background: `conic-gradient(${stops})` }} />
                          <ul className="grid min-w-0 flex-1 gap-2">
                            {list.map((g, i) => (
                              <li key={g.id} className="flex items-center gap-2 text-sm font-bold text-ink-900">
                                <span className="h-3 w-3 shrink-0 rounded" style={{ background: colors[i % colors.length] }} />
                                <span className="min-w-0 flex-1 truncate">{g.icon} {g.title}</span>
                                <span className="text-ink-900/60">{fmtHours(g.totalMinutes, lang)} · {bnDigits(Math.round((g.totalMinutes / total) * 100), lang)}%</span>
                              </li>
                            ))}
                          </ul>
                        </>);
                      })()}
                    </div>
                    <h3 className="mt-7 font-display text-sm font-bold text-ink-900">{lang === "bn" ? "Goal অনুযায়ী অগ্রগতি" : "Progress by goal"}</h3>
                    <div className="mt-3 grid gap-3">
                      {(stats.goals || []).filter((g) => !g.archived).map((g) => (
                        <div key={g.id}>
                          <div className="flex justify-between gap-2 text-sm font-bold text-ink-900"><span className="truncate">{g.icon} {g.title}</span><span>{bnDigits(g.progress, lang)}%</span></div>
                          <div className="mt-1 h-3 overflow-hidden rounded-full bg-ink-900/10"><div className="h-full rounded-full bg-volt-400" style={{ width: `${g.progress}%` }} /></div>
                        </div>
                      ))}
                    </div>
                  </>) : <p className="mt-4 rounded-2xl bg-ink-900/5 px-4 py-8 text-center font-semibold text-ink-900/60">{lang === "bn" ? "এখনো Graph বানানোর মতো data নেই। Dashboard-এ কাজ টিক দিলে এখানে Bar Graph আর Pie Chart দেখা যাবে।" : "Not enough data for charts yet. Tick off work on the dashboard and the bar graph and pie chart will appear here."}</p>}
                </section>
              )}
              {section === "countdown" && (
                <section className="panel rounded-3xl p-5 sm:p-7">
                  <h2 className="font-display text-lg font-bold text-ink-900">⏳ Countdown</h2>
                  <div className="mt-4 grid gap-3">
                    {(stats?.goals || []).filter((g) => !g.archived && g.endDate).map((g) => {
                      const days = daysLeft(g);
                      return (
                        <div key={g.id} className="done-task flex flex-wrap items-center gap-3 rounded-3xl px-5 py-4">
                          <span className="text-2xl">{g.icon}</span>
                          <span className="min-w-0 flex-1"><span className="block truncate font-display font-bold text-ink-900">{g.title}</span>
                          <span className="text-xs font-bold text-ink-900/60">{bnDigits(g.endDate, lang)}</span></span>
                          <span className="display text-xl text-ember-500">{days >= 0 ? `${bnDigits(days, lang)} ${lang === "bn" ? "দিন বাকি" : "days left"}` : (lang === "bn" ? "সময় শেষ" : "Finished")}</span>
                        </div>
                      );
                    })}
                    {!(stats?.goals || []).some((g) => !g.archived && g.endDate) && <p className="rounded-2xl bg-ink-900/5 px-4 py-8 text-center font-semibold text-ink-900/60">{lang === "bn" ? "কোনো Goal-এ deadline বসানো নেই। Goal বানানোর সময় শেষের তারিখ দিলে এখানে Countdown দেখা যাবে।" : "No goal has a deadline yet. Set an end date when creating a goal and its countdown will show here."}</p>}
                  </div>
                </section>
              )}
          {section === "profile" && (
            <section className="panel rounded-3xl p-5 sm:p-7">
              <h2 className="font-display text-lg font-bold text-ink-900">👤 {lang === "bn" ? "Profile" : "Profile"}</h2>
              <form onSubmit={saveAvatar} className="mt-4 grid gap-4 rounded-3xl bg-ink-900/5 p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="relative shrink-0">
                    {avatarInput.trim() && avatarStatus !== "bad" ? (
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
                    <span className="block font-display text-base font-bold text-ink-900">📷 {t(lang, "profilePhoto")}</span>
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
                  {avatarStatus === "checking" && <p className="mt-2 text-sm font-bold text-ink-900/70">{t(lang, "photoChecking")}</p>}
                  {avatarStatus === "ok" && avatarInput.trim() && (
                    <p className="mt-2 text-sm font-bold text-orange-700">
                      {avatarInput.trim() === (user.avatarUrl || user.avatar || "")
                        ? (bn ? "এই ছবিটাই এখন saved আছে ✓" : "This photo is already saved ✓")
                        : (bn ? "নতুন ছবি ঠিক আছে ✓ এখন Save করুন।" : "New photo looks good ✓ Now save it.")}
                    </p>
                  )}
                  {avatarStatus === "bad" && <p className="mt-2 text-sm font-bold text-red-700">{t(lang, "photoBad")}</p>}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="submit"
                    disabled={busy === "avatar" || avatarStatus === "checking" || avatarStatus === "bad" || avatarInput.trim() === (user.avatarUrl || user.avatar || "")}
                    className="grad-btn h-12 flex-1 rounded-full font-display text-sm font-bold shadow-lg disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
                  >
                    {busy === "avatar" ? "..." : t(lang, "photoSave")}
                  </button>
                  {(user.avatarUrl || user.avatar) && (
                    <button
                      type="button"
                      onClick={removeAvatar}
                      disabled={busy === "avatar"}
                      className="h-12 shrink-0 rounded-full border border-red-300 bg-red-500/10 px-5 font-display text-sm font-bold text-red-700 transition hover:bg-red-500/20 disabled:opacity-50"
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
                <button type="submit" disabled={busy === "name"} className="grad-btn h-12 w-full rounded-full font-display text-sm font-bold disabled:opacity-50">
                  {busy === "name" ? "..." : lang === "bn" ? "নাম Save করুন" : "Save name"}
                </button>
              </form>
              {user.role === "admin" && (
                <a href="/admin" className="grad-btn mt-6 flex h-12 w-full items-center justify-center rounded-full font-display text-sm font-bold shadow-lg">
                  🛡️ {lang === "bn" ? "Admin Panel খুলুন" : "Open Admin Panel"}
                </a>
              )}
              <div className="mt-6 border-t border-ink-900/10 pt-5">
                <button type="button" onClick={logout}
                  className="h-12 w-full rounded-full border border-red-300 bg-red-500/10 font-display text-sm font-bold text-red-700 transition hover:bg-red-500/20">
                  {t(lang, "logout")}
                </button>
              </div>
            </section>

            )}
            {section === "password" && (
            <section className="panel rounded-3xl p-5 sm:p-7">
              <h2 className="font-display text-lg font-bold text-ink-900">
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
                  label={lang === "bn" ? "নতুন Password (কমপক্ষে ৮ অক্ষর)" : "New password (at least 8 characters)"}
                  value={newPassword}
                  onChange={setNewPassword}
                  autoComplete="new-password"
                />
                <button type="submit" disabled={busy === "password" || newPassword.length < 8} className="grad-btn h-12 w-full rounded-full font-display text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50">
                  {busy === "password" ? "..." : user.hasPassword ? (lang === "bn" ? "Password বদলান" : "Change password") : (lang === "bn" ? "Password বসান" : "Set password")}
                </button>
              </form>
            </section>
            )}
            {section === "prefs" && (<div className="grid gap-5">
            <section className="panel rounded-3xl p-6 sm:p-7">
              <h2 className="font-display text-lg font-bold text-ink-900">🔔 {bn ? "Reminder ও Preferences" : "Reminders & preferences"}</h2>
              <form onSubmit={savePreferences} className="mt-4 grid gap-5">
                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-ink-900/5 px-4 py-3">
                  <span className="text-sm font-bold text-ink-900">{bn ? "প্রতিদিন Reminder" : "Daily reminder"}</span>
                  <input type="checkbox" checked={prefs.reminderEnabled} onChange={(e) => setPrefs({ ...prefs, reminderEnabled: e.target.checked })} className="h-5 w-5 shrink-0" />
                </label>
                <p className="rounded-2xl bg-ink-900/5 px-4 py-3 text-sm font-bold text-ink-900">
                  🕗 {bn ? "প্রতিদিন রাত ৮টায় (ঢাকা) reminder যাবে। সাপ্তাহিক report-ও রবিবার রাত ৮টায় একই সঙ্গে যাবে।" : "Reminders are sent daily at 8:00 PM (Dhaka). The weekly report goes at the same time on Sunday."}
                </p>
                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-ink-900/5 px-4 py-3">
                  <span className="text-sm font-bold text-ink-900">{bn ? "সাপ্তাহিক Report Email" : "Weekly report email"}</span>
                  <input type="checkbox" checked={prefs.weeklyReportEnabled} onChange={(e) => setPrefs({ ...prefs, weeklyReportEnabled: e.target.checked })} className="h-5 w-5 shrink-0" />
                </label>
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
                <button type="submit" disabled={busy === "prefs"} className="grad-btn h-12 w-full rounded-full font-display text-sm font-bold disabled:opacity-50">
                  {busy === "prefs" ? "..." : bn ? "Preferences Save করুন" : "Save preferences"}
                </button>
              </form>
            </section>

            <div className="grid gap-5">
              <section className="panel rounded-3xl p-6 sm:p-7">
                <h2 className="font-display text-lg font-bold text-ink-900">🌙 {bn ? "Dark Mode" : "Dark mode"}</h2>
                <p className="mt-1.5 text-sm text-ink-900/60">
                  {bn ? "রাতে চোখের জন্য আরামদায়ক। পছন্দ এই Browser-এ Save থাকে।" : "Easier on the eyes at night. Your choice is saved in this browser."}
                </p>
                <button type="button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-pressed={theme === "dark"} className="ghost-btn mt-4 w-full rounded-full py-3 font-display text-sm font-bold">
                  {theme === "dark" ? (bn ? "☀ Light Mode চালু করুন" : "☀ Switch to light mode") : (bn ? "🌙 Dark Mode চালু করুন" : "🌙 Switch to dark mode")}
                </button>
                <Link href="/report" className="grad-btn mt-3 block w-full rounded-full py-3 text-center font-display text-sm font-bold">
                  📊 {bn ? "মাসিক Report দেখুন" : "View monthly report"}
                </Link>
              </section>

              <section className="panel rounded-3xl p-6 sm:p-7">
                <h2 className="font-display text-lg font-bold text-ink-900">🔗 {bn ? "অগ্রগতি Share করুন" : "Share your progress"}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-900/60">
                  {bn
                    ? "Share Link থাকলে যে কেউ আপনার Goal, Streak আর কাজের ঘণ্টা দেখতে পারবে। Note, Diary আর Email কখনো Share হবে না।"
                    : "With a share link, anyone can see your goals, streaks and hours. Notes, diary entries and your email are never shared."}
                </p>
                {shareEnabled && shareUrl && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <input id="settings-share-url" type="text" readOnly value={shareUrl} onFocus={(e) => e.target.select()} className="field min-w-0 flex-1" aria-label={bn ? "Share Link" : "Share link"} />
                    <button type="button" onClick={copyShareUrl} className="grad-btn shrink-0 rounded-full px-5 py-3 text-sm font-bold">
                      {copied ? (bn ? "Copy হয়েছে ✓" : "Copied ✓") : (bn ? "Copy করুন" : "Copy")}
                    </button>
                  </div>
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                  {!shareEnabled ? (
                    <button type="button" disabled={busy === "share"} onClick={() => shareAction("enable")} className="grad-btn rounded-full px-6 py-3 font-display text-sm font-bold disabled:opacity-50">
                      {busy === "share" ? "..." : bn ? "Share Link চালু করুন" : "Turn on share link"}
                    </button>
                  ) : (
                    <>
                      {!shareUrl && (
                        <button type="button" disabled={busy === "share"} onClick={() => shareAction("enable")} className="grad-btn rounded-full px-6 py-3 font-display text-sm font-bold disabled:opacity-50">
                          {busy === "share" ? "..." : bn ? "নতুন Share Link বানান" : "Create a new share link"}
                        </button>
                      )}
                      <button type="button" disabled={busy === "share"} onClick={() => shareAction("disable")} className="rounded-full border border-red-300 bg-red-500/10 px-6 py-3 font-display text-sm font-bold text-red-700 transition hover:bg-red-500/20 disabled:opacity-50">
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
            </div>)}
          {section === "danger" && (
          <section className="rounded-3xl border border-red-200 bg-red-50 p-5 sm:p-7">
            <h2 className="font-display text-lg font-bold text-red-700">⚠️ {lang === "bn" ? "Danger Zone" : "Danger zone"}</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-red-800/80">
              {lang === "bn"
                ? "Account মুছলে আপনার সব Goal, অগ্রগতি আর Data চিরদিনের জন্য মুছে যাবে। এটা ফেরানো যাবে না।"
                : "Deleting your account permanently removes all your goals, progress and data. This cannot be undone."}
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
                className="h-12 w-full rounded-xl bg-red-600 font-display text-sm font-bold text-white shadow-lg shadow-red-600/30 transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto sm:px-8"
              >
                {busy === "delete" ? "..." : lang === "bn" ? "আমার Account মুছে ফেলুন" : "Delete my account"}
              </button>
            </form>
          </section>
            )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
