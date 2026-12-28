"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import TopBar from "@/components/TopBar";
import Avatar from "@/components/Avatar";
import { useLang } from "@/components/Providers";
import { t } from "@/lib/i18n";
import { fetchMe } from "@/lib/session";
import { bnDigits } from "@/lib/stats";

function fmtDate(v, lang) {
  if (!v) return lang === "bn" ? "কখনো না" : "Never";
  const d = new Date(v);
  const diffMin = Math.round((Date.now() - d.getTime()) / 60000);
  if (diffMin < 2) return lang === "bn" ? "এখনই সক্রিয়" : "Active now";
  if (diffMin < 60)
    return lang === "bn"
      ? `${bnDigits(diffMin, lang)} মিনিট আগে`
      : `${diffMin} min ago`;
  if (diffMin < 1440)
    return lang === "bn"
      ? `${bnDigits(Math.round(diffMin / 60), lang)} ঘণ্টা আগে`
      : `${Math.round(diffMin / 60)} hours ago`;
  return bnDigits(
    d.toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }),
    lang,
  );
}

export default function AdminPage() {
  const router = useRouter();
  const { lang } = useLang();
  const [user, setUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [detail, setDetail] = useState(null);
  const [busyId, setBusyId] = useState("");

  async function load() {
    const usersPromise = fetch("/api/admin/users").catch(() => null);
    const meUser = await fetchMe();
    if (!meUser) {
      router.push("/login");
      return;
    }
    setUser(meUser);
    const r = await usersPromise;
    const data = r ? await r.json().catch(() => ({})) : {};
    if (!r) {
      setError(
        lang === "bn"
          ? "Internet সংযোগে সমস্যা হয়েছে। আবার চেষ্টা করুন।"
          : "Network problem. Please try again.",
      );
      return;
    }
    if (!r.ok) {
      setError(data.error || "Admin only.");
      return;
    }
    setUsers(data.users);
    setStats(data.stats);
  }
  useEffect(() => {
    load();
  }, []);

  async function act(id, fn) {
    setBusyId(id);
    try {
      const r = await fn();
      const data = await r.json().catch(() => ({}));
      if (!r.ok) {
        setError(data.error || "Failed.");
        alert(data.error || "Failed.");
        return;
      }
      setError("");
      await load();
    } finally {
      setBusyId("");
    }
  }
  const patch = (id, body) =>
    act(id, () =>
      fetch(`/api/admin/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    );
  async function viewGoals(u) {
    setBusyId(u.id);
    try {
      const r = await fetch(`/api/admin/users/${u.id}`).catch(() => null);
      const data = r ? await r.json().catch(() => ({})) : {};
      if (!r || !r.ok) {
        setError(data.error || "Failed.");
        alert(data.error || "Failed.");
        return;
      }
      setDetail(data);
    } finally {
      setBusyId("");
    }
  }
  async function deleteUser(u) {
    const msg =
      lang === "bn"
        ? `${u.name} (${u.email})-কে মুছে ফেলবেন? তার সব Goal-ও মুছে যাবে। এটা ফেরানো যাবে না।`
        : `Delete ${u.name} (${u.email})? All their goals will be deleted too. This cannot be undone.`;
    if (!confirm(msg)) return;
    await act(u.id, () =>
      fetch(`/api/admin/users/${u.id}`, { method: "DELETE" }),
    );
    if (detail?.user?.id === u.id) setDetail(null);
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) =>
      `${u.name} ${u.email} ${u.role}`.toLowerCase().includes(q),
    );
  }, [users, search]);

  const statCards = stats
    ? [
        ["👥", lang === "bn" ? "মোট User" : "Total users", stats.totalUsers],
        ["🟣", lang === "bn" ? "আজ সক্রিয়" : "Active today", stats.activeToday],
        [
          "🔥",
          lang === "bn" ? "এই সপ্তাহে সক্রিয়" : "Active this week",
          stats.activeThisWeek,
        ],
        ["🎯", lang === "bn" ? "মোট Goal" : "Total goals", stats.totalGoals],
        [
          "⏱️",
          lang === "bn" ? "এই সপ্তাহে মোট কাজ" : "Hours this week",
          lang === "bn"
            ? `${bnDigits(stats.hoursThisWeek, lang)} ঘণ্টা`
            : `${stats.hoursThisWeek} hours`,
        ],
        [
          "✨",
          lang === "bn" ? "এই সপ্তাহে নতুন User" : "New users this week",
          stats.newUsersThisWeek,
        ],
      ]
    : [];

  return (
    <div className="summit-bg relative min-h-screen overflow-x-clip">
      <div className="relative">
        <TopBar user={user} />
        <main className="mx-auto w-full max-w-7xl px-4 pb-14 pt-8 sm:px-6">
          <span className="kicker">
            🛡️{" "}
            {lang === "bn"
              ? "শুধু Admin-এর জন্য · Full Control"
              : "Admin only · Full control"}
          </span>
          <h1 className="headline mt-3 text-4xl text-ink-900 sm:text-6xl">
            {lang === "bn" ? (
              <>
                Admin <span className="text-ember-500">Basecamp</span>
              </>
            ) : (
              <>
                Admin <span className="text-ember-500">basecamp</span>
              </>
            )}
          </h1>
          <p className="mt-2 max-w-2xl text-sm font-semibold text-ink-900/60">
            {lang === "bn"
              ? "কতজন User আছে, কারা আজ ও এই সপ্তাহে কাজ করেছে, কে কত ঘণ্টা কাজ করেছে — সব এখানে। Role বদল, Disable/Enable, Goal দেখা আর User মোছাও এখান থেকে।"
              : "How many users there are, who worked today and this week, and how many hours each person tracked. Change roles, disable or enable, view goals and delete users from here."}
          </p>
          {error && (
            <div
              role="alert"
              className="mt-5 rounded-3xl border border-red-300 bg-red-500/10 p-5"
            >
              <p className="font-bold text-red-700">
                {lang === "bn"
                  ? "এই পাতা শুধু Admin-এর জন্য।"
                  : "This page is for admins only."}
              </p>
              <a
                href="/dashboard"
                className="mt-3 inline-block rounded-full bg-ink-900 px-5 py-2 text-sm font-bold text-white"
              >
                {lang === "bn"
                  ? "← আমার Dashboard-এ যান"
                  : "← Go to my dashboard"}
              </a>
            </div>
          )}

          {stats && (
            <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              {statCards.map(([icon, label, value], i) => {
                const styles = [
                  "pitch-art text-white",
                  "bg-volt-400 text-ink-900",
                  "panel text-ink-900",
                  "bg-ember-500 text-white",
                  "panel text-ink-900",
                  "bg-volt-400 text-ink-900",
                ];
                return (
                  <div
                    key={label}
                    className={`relative overflow-hidden rounded-[1.8rem] p-5 transition duration-300 hover:-translate-y-1.5 ${styles[i % styles.length]}`}
                  >
                    <p className="relative text-2xl">{icon}</p>
                    <p className="display relative mt-2 text-4xl">
                      {bnDigits(value, lang)}
                    </p>
                    <p className="relative mt-1 text-[11px] font-bold uppercase tracking-[0.16em] opacity-70">
                      {label}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          <section className="panel mt-5 rounded-[2rem] p-6 sm:p-7">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="font-display text-xl font-bold text-ink-900">
                {t(lang, "users")} · {bnDigits(filtered.length, lang)}
              </h2>
              <div className="ml-auto w-full sm:w-80">
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={
                    lang === "bn"
                      ? "নাম বা Email দিয়ে খুঁজুন…"
                      : "Search by name or email…"
                  }
                  className="field w-full"
                  aria-label="Search users"
                />
              </div>
            </div>
            <div className="mt-5 grid gap-3">
              {filtered.map((u) => (
                <div
                  key={u.id}
                  className={`rounded-3xl border p-5 ${u.disabled ? "border-red-300 bg-red-500/[0.07]" : "border-ink-900/10 bg-ink-900/5"}`}
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="relative shrink-0">
                      <Avatar user={u} size={48} textClass="text-lg" />
                      <span
                        className={`absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-cream-50 ${u.activeToday ? "bg-volt-400" : "bg-zinc-500"}`}
                      />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-bold text-ink-900">
                        {u.name}
                        {user && u.id === user.id && (
                          <span className="ml-2 rounded-full bg-volt-400 px-2 py-0.5 text-[10px] font-bold text-ink-900">
                            {lang === "bn" ? "আপনি" : "You"}
                          </span>
                        )}
                        {u.disabled && (
                          <span className="ml-2 rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-bold text-white">
                            Disabled
                          </span>
                        )}
                      </p>
                      <p className="truncate text-sm text-ink-900/60">
                        {u.email} · {u.provider}
                      </p>
                    </div>
                    <span
                      className={`ml-auto rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider ${u.role === "admin" ? "bg-volt-400 text-ink-900" : "bg-volt-400/25 text-ink-900/60"}`}
                    >
                      {u.role}
                    </span>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2.5 text-center sm:grid-cols-5">
                    {[
                      [
                        lang === "bn" ? "যোগ দিয়েছেন" : "Joined",
                        fmtDate(u.createdAt, lang),
                      ],
                      [
                        lang === "bn" ? "শেষ সক্রিয়" : "Last active",
                        fmtDate(u.lastActiveAt || u.lastLoginAt, lang),
                      ],
                      [
                        lang === "bn" ? "শেষ Login" : "Last login",
                        fmtDate(u.lastLoginAt, lang),
                      ],
                      ["Goals", u.goalCount],
                      [
                        lang === "bn" ? "এই সপ্তাহে কাজ" : "Hours this week",
                        lang === "bn"
                          ? `${bnDigits(u.hoursThisWeek, lang)} ঘণ্টা`
                          : `${u.hoursThisWeek} hours`,
                      ],
                    ].map(([label, value]) => (
                      <div
                        key={label}
                        className="rounded-2xl bg-ink-900/5 px-2 py-2.5"
                      >
                        <p className="truncate text-sm font-bold text-ink-900">
                          {bnDigits(value, lang)}
                        </p>
                        <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-ink-900/60">
                          {label}
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      disabled={busyId === u.id}
                      onClick={() => viewGoals(u)}
                      className="ghost-btn rounded-full px-4 py-2 text-sm font-bold disabled:opacity-50"
                    >
                      👁️ {lang === "bn" ? "Goal দেখুন" : "View goals"}
                    </button>
                    {u.role === "admin" ? (
                      <button
                        disabled={busyId === u.id}
                        onClick={() => patch(u.id, { role: "user" })}
                        className="ghost-btn rounded-full px-4 py-2 text-sm font-bold disabled:opacity-50"
                      >
                        {t(lang, "makeUser")}
                      </button>
                    ) : (
                      <button
                        disabled={busyId === u.id}
                        onClick={() => patch(u.id, { role: "admin" })}
                        className="rounded-full bg-volt-400 px-4 py-2 text-sm font-bold text-ink-900 transition hover:bg-volt-300 disabled:opacity-50"
                      >
                        {t(lang, "makeAdmin")}
                      </button>
                    )}
                    {u.disabled ? (
                      <button
                        disabled={busyId === u.id}
                        onClick={() => patch(u.id, { disabled: false })}
                        className="grad-btn rounded-full px-4 py-2 text-sm font-bold disabled:opacity-50"
                      >
                        ✅ {lang === "bn" ? "Enable করুন" : "Enable"}
                      </button>
                    ) : (
                      <button
                        disabled={busyId === u.id}
                        onClick={() => patch(u.id, { disabled: true })}
                        className="rounded-full border border-ember-400/60 bg-ember-400/15 px-4 py-2 text-sm font-bold text-ember-500 transition hover:bg-ember-400/25 disabled:opacity-50"
                      >
                        🚫 {lang === "bn" ? "Disable করুন" : "Disable"}
                      </button>
                    )}
                    <button
                      disabled={busyId === u.id}
                      onClick={() => deleteUser(u)}
                      className="ml-auto rounded-full border border-red-300 bg-red-500/15 px-4 py-2 text-sm font-bold text-red-700 transition hover:bg-red-500/25 disabled:opacity-50"
                    >
                      🗑️ {lang === "bn" ? "User মুছুন" : "Delete user"}
                    </button>
                  </div>
                </div>
              ))}
              {!filtered.length && !error && (
                <p className="rounded-3xl border border-ink-900/10 bg-ink-900/5 p-6 text-center font-semibold text-ink-900/60">
                  {search
                    ? lang === "bn"
                      ? "এই নাম/Email-এ কোনো User পাওয়া যায়নি।"
                      : "No user matches that search."
                    : lang === "bn"
                      ? "এখনো কোনো User নেই।"
                      : "No users yet."}
                </p>
              )}
            </div>
          </section>

          {detail && (
            <section className="panel mt-5 rounded-[2rem] p-6 sm:p-7">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="font-display text-xl font-bold text-ink-900">
                  {detail.user.icon || "🎯"} {detail.user.name}
                </h2>
                <span className="rounded-full bg-volt-400/25 px-3 py-1 text-xs font-bold text-ink-900/60">
                  {detail.user.email}
                </span>
                <button
                  onClick={() => setDetail(null)}
                  className="ghost-btn ml-auto rounded-full px-4 py-2 text-sm font-bold"
                >
                  {lang === "bn" ? "বন্ধ করুন" : "Close"}
                </button>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {detail.goals.map((g) => (
                  <div
                    key={g.id}
                    className="rounded-3xl border border-ink-900/10 bg-ink-900/5 p-5"
                  >
                    <p className="font-display font-bold text-ink-900">
                      {g.icon} {g.title}
                    </p>
                    <p className="mt-1 text-xs font-bold uppercase tracking-wider text-ember-500">
                      {g.category} ·{" "}
                      {g.startDate ? bnDigits(g.startDate, lang) : "—"} →{" "}
                      {g.endDate ? bnDigits(g.endDate, lang) : "—"}
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-center">
                      {[
                        [
                          lang === "bn" ? "মোট কাজ" : "Total",
                          lang === "bn"
                            ? `${bnDigits(Math.round((g.totalMinutes / 60) * 10) / 10, lang)} ঘণ্টা`
                            : `${Math.round((g.totalMinutes / 60) * 10) / 10} hours`,
                        ],
                        [
                          lang === "bn" ? "এই সপ্তাহে" : "This week",
                          lang === "bn"
                            ? `${bnDigits(Math.round((g.minutesThisWeek / 60) * 10) / 10, lang)} ঘণ্টা`
                            : `${Math.round((g.minutesThisWeek / 60) * 10) / 10} hours`,
                        ],
                        [
                          lang === "bn" ? "সক্রিয় দিন" : "Active days",
                          g.activeDays,
                        ],
                        [
                          "Milestone",
                          `${g.milestonesDone}/${g.milestonesTotal}`,
                        ],
                      ].map(([label, value]) => (
                        <div
                          key={label}
                          className="rounded-2xl bg-ink-900/5 px-2 py-2"
                        >
                          <p className="text-sm font-bold text-ink-900">
                            {bnDigits(value, lang)}
                          </p>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-ink-900/60">
                            {label}
                          </p>
                        </div>
                      ))}
                    </div>
                    <p className="mt-3 text-xs font-semibold text-ink-900/60">
                      {lang === "bn" ? "শেষ কাজের দিন" : "Last active day"}:{" "}
                      {g.lastDay ? bnDigits(g.lastDay, lang) : "—"}
                    </p>
                  </div>
                ))}
                {!detail.goals.length && (
                  <p className="rounded-3xl border border-ink-900/10 bg-ink-900/5 p-5 font-semibold text-ink-900/60">
                    {lang === "bn"
                      ? "এই User এখনো কোনো Goal বানায়নি।"
                      : "This user has not created any goal yet."}
                  </p>
                )}
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
