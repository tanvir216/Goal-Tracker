"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import TopBar from "@/components/TopBar";
import { useLang } from "@/components/Providers";
import { fetchMe } from "@/lib/session";
import { bnDigits, dateStr, fmtDate, fmtHours } from "@/lib/stats";

function monthLabel(month, lang) {
  const d = new Date(`${month}-01T12:00:00`);
  if (Number.isNaN(d.getTime())) return bnDigits(month, lang);
  return bnDigits(
    d.toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", {
      month: "long",
      year: "numeric",
    }),
    lang,
  );
}

function goalMonthStats(goal, month) {
  const days = (goal.days || []).filter(
    (d) => typeof d.date === "string" && d.date.startsWith(month),
  );
  const totalMinutes = days.reduce((s, d) => s + (d.totalMinutes || 0), 0);
  const activeDays = days.filter(
    (d) => (d.totalMinutes || 0) > 0 || (d.done || []).length > 0,
  ).length;
  const ticks = days.reduce((s, d) => s + (d.done || []).length, 0);
  const best = days.reduce(
    (acc, d) =>
      (d.totalMinutes || 0) > acc.minutes
        ? { date: d.date, minutes: d.totalMinutes || 0 }
        : acc,
    { date: "", minutes: 0 },
  );
  const moods = {};
  days.forEach((d) => {
    const mood = d.mood || d.moodLabel || "";
    if (mood) moods[mood] = (moods[mood] || 0) + 1;
  });
  const diary = days
    .map((d) => ({
      date: d.date,
      text: (d.diary || d.diaryEntry || d.journal || d.note || "").trim(),
    }))
    .filter((d) => d.text)
    .sort((a, b) => a.date.localeCompare(b.date));
  const milestones = (goal.milestones || []).filter((m) => {
    if (!m.done) return false;
    const when = m.doneAt || m.completedAt || m.date || "";
    return !when || String(when).startsWith(month);
  });
  return {
    days,
    totalMinutes,
    activeDays,
    ticks,
    best,
    moods,
    diary,
    milestones,
  };
}

export default function ReportPage() {
  const router = useRouter();
  const { lang } = useLang();
  const bn = lang === "bn";
  const [user, setUser] = useState(null);
  const [goals, setGoals] = useState([]);
  const [month, setMonth] = useState(() => dateStr().slice(0, 7));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    const goalsPromise = fetch("/api/goals", { cache: "no-store" }).catch(() => null);
    const me = await fetchMe();
    if (!me) {
      router.push("/login");
      return;
    }
    setUser(me);
    const r = await goalsPromise;
    const data = r ? await r.json().catch(() => ({})) : {};
    setLoading(false);
    if (!r || !r.ok) {
      setError(
        data.error ||
          (bn
            ? "Report-এর Data লোড করা যায়নি। Internet দেখে আবার চেষ্টা করুন।"
            : "Could not load report data. Check your connection and try again."),
      );
      return;
    }
    setGoals(data.goals || []);
  }

  useEffect(() => {
    load();
  }, []);

  const rows = useMemo(
    () => goals.map((goal) => ({ goal, stats: goalMonthStats(goal, month) })),
    [goals, month],
  );
  const totals = useMemo(
    () =>
      rows.reduce(
        (acc, { stats }) => ({
          minutes: acc.minutes + stats.totalMinutes,
          activeDays: acc.activeDays + stats.activeDays,
          ticks: acc.ticks + stats.ticks,
        }),
        { minutes: 0, activeDays: 0, ticks: 0 },
      ),
    [rows],
  );

  return (
    <div className="summit-bg relative min-h-screen overflow-x-clip">
      <TopBar user={user} />
      <main className="print-report mx-auto w-full max-w-6xl px-4 pb-16 pt-8 sm:px-6">
        <div className="no-print flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="kicker">
              📊 {bn ? "মাসিক Report" : "Monthly report"}
            </span>
            <h1 className="headline mt-3 text-4xl text-ink-900 sm:text-6xl">
              {bn ? (
                <>
                  মাসের <span className="text-ember-500">হিসাব</span>
                </>
              ) : (
                <>
                  Month in <span className="text-ember-500">review</span>
                </>
              )}
            </h1>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label htmlFor="report-month" className="field-label">
                {bn ? "মাস বেছে নিন" : "Choose month"}
              </label>
              <input
                id="report-month"
                type="month"
                value={month}
                onChange={(e) => e.target.value && setMonth(e.target.value)}
                className="field !w-auto"
              />
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="grad-btn h-12 rounded-full px-6 text-sm font-bold tracking-wide"
            >
              🖨️ {bn ? "Print / PDF Save" : "Print / save PDF"}
            </button>
          </div>
        </div>

        <div className="mt-4 hidden print:block">
          <h1 className="headline text-4xl">
            {bn ? "মাসিক Report" : "Monthly report"} — {monthLabel(month, lang)}
          </h1>
          {user && <p className="mt-1 font-bold">{user.name}</p>}
        </div>
        <p className="mt-3 text-sm font-bold text-ink-900/60">
          {monthLabel(month, lang)}
          {user ? ` · ${user.name}` : ""}
        </p>

        {loading ? (
          <p className="py-20 text-center font-display text-lg font-bold tracking-widest text-ember-500">
            {bn ? "লোড হচ্ছে…" : "Loading…"}
          </p>
        ) : error ? (
          <section className="panel mx-auto mt-8 max-w-xl rounded-[2rem] p-8 text-center">
            <p className="text-5xl" aria-hidden="true">
              ⚠️
            </p>
            <h2 className="headline mt-4 text-3xl text-ink-900">
              {bn ? "Report লোড হয়নি" : "Report did not load"}
            </h2>
            <p
              role="alert"
              className="mt-3 text-sm font-semibold leading-relaxed text-ink-900/65"
            >
              {error}
            </p>
            <button
              type="button"
              onClick={load}
              className="grad-btn mt-6 rounded-full px-7 py-3 text-sm font-bold tracking-wide"
            >
              {bn ? "আবার চেষ্টা করুন" : "Try again"}
            </button>
          </section>
        ) : (
          <>
            <section className="pitch-art print-avoid-break mt-6 rounded-[2rem] p-6 text-white sm:p-8">
              <div className="relative grid grid-cols-3 gap-3">
                {[
                  [
                    "⏱️",
                    bn ? "মোট কাজ" : "Total work",
                    bnDigits(fmtHours(totals.minutes, lang), lang),
                  ],
                  [
                    "📅",
                    bn ? "সক্রিয় দিন" : "Active days",
                    bnDigits(totals.activeDays, lang),
                  ],
                  [
                    "✓",
                    bn ? "শেষ করা টিক" : "Ticks done",
                    bnDigits(totals.ticks, lang),
                  ],
                ].map(([icon, label, value]) => (
                  <div
                    key={label}
                    className="rounded-3xl border border-white/15 bg-white/5 p-4 text-center backdrop-blur"
                  >
                    <p className="text-xl">{icon}</p>
                    <p className="display mt-1 text-2xl text-white sm:text-3xl">
                      {value}
                    </p>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-cream-100/60">
                      {label}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {!rows.length && (
              <section className="panel mt-5 rounded-[2rem] p-8 text-center">
                <p className="font-semibold text-ink-900/65">
                  {bn
                    ? "এখনো কোনো Goal নেই, তাই Report-ও খালি।"
                    : "No goals yet, so the report is empty."}
                </p>
                <Link
                  href="/dashboard"
                  className="grad-btn no-print mt-5 inline-flex rounded-full px-7 py-3 text-sm font-bold tracking-wide"
                >
                  {bn ? "Goal বানান" : "Create a goal"} →
                </Link>
              </section>
            )}

            <div className="mt-5 grid gap-5">
              {rows.map(({ goal, stats }) => (
                <article
                  key={goal._id || goal.id || goal.title}
                  className="panel print-avoid-break overflow-hidden rounded-[2rem]"
                  style={{ borderTop: `6px solid ${goal.color || "#DDF491"}` }}
                >
                  <div className="p-6 sm:p-7">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-3xl" aria-hidden="true">
                        {goal.icon || "🎯"}
                      </span>
                      <h2 className="headline min-w-0 break-words text-2xl text-ink-900 sm:text-3xl">
                        {goal.title}
                      </h2>
                      {goal.archived && (
                        <span className="rounded-full bg-ink-900/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-ink-900/60">
                          {bn ? "Archive করা" : "Archived"}
                        </span>
                      )}
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-2.5 text-center lg:grid-cols-5">
                      {[
                        [
                          bn ? "মোট মিনিট" : "Total minutes",
                          bnDigits(stats.totalMinutes, lang),
                        ],
                        [
                          bn ? "মোট ঘণ্টা" : "Total hours",
                          bnDigits(fmtHours(stats.totalMinutes, lang), lang),
                        ],
                        [
                          bn ? "সক্রিয় দিন" : "Active days",
                          bnDigits(stats.activeDays, lang),
                        ],
                        [
                          bn ? "শেষ করা টিক" : "Ticks done",
                          bnDigits(stats.ticks, lang),
                        ],
                        [
                          bn ? "সেরা দিন" : "Best day",
                          stats.best.date
                            ? `${bnDigits(fmtDate(stats.best.date, lang), lang)} · ${bnDigits(fmtHours(stats.best.minutes, lang), lang)}`
                            : "—",
                        ],
                      ].map(([label, value]) => (
                        <div
                          key={label}
                          className="rounded-2xl bg-ink-900/5 px-2 py-3"
                        >
                          <p className="break-words text-sm font-bold text-ink-900 sm:text-base">
                            {value}
                          </p>
                          <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-ink-900/60">
                            {label}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="mt-5 grid gap-5 lg:grid-cols-3">
                      <div>
                        <h3 className="font-display text-sm font-bold tracking-widest text-ink-900">
                          🙂 {bn ? "Mood" : "Moods"}
                        </h3>
                        {Object.keys(stats.moods).length ? (
                          <div className="mt-2 flex flex-wrap gap-2">
                            {Object.entries(stats.moods).map(
                              ([mood, count]) => (
                                <span
                                  key={mood}
                                  className="rounded-full bg-volt-400/25 px-3 py-1.5 text-xs font-bold text-ink-800"
                                >
                                  {mood} · {bnDigits(count, lang)}
                                </span>
                              ),
                            )}
                          </div>
                        ) : (
                          <p className="mt-2 text-sm font-semibold text-ink-900/60">
                            {bn
                              ? "এই মাসে Mood লেখা নেই।"
                              : "No moods logged this month."}
                          </p>
                        )}
                      </div>
                      <div>
                        <h3 className="font-display text-sm font-bold tracking-widest text-ink-900">
                          🏁 {bn ? "শেষ করা Milestone" : "Milestones done"}
                        </h3>
                        {stats.milestones.length ? (
                          <ul className="mt-2 grid gap-1.5 text-sm font-semibold text-ink-900/80">
                            {stats.milestones.map((m) => (
                              <li key={m.id || m.title}>
                                ✓ {m.title}
                                {m.doneAt || m.completedAt || m.date
                                  ? ` · ${bnDigits(fmtDate(String(m.doneAt || m.completedAt || m.date).slice(0, 10), lang), lang)}`
                                  : ""}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="mt-2 text-sm font-semibold text-ink-900/60">
                            {bn
                              ? "এই মাসে কোনো Milestone শেষ হয়নি।"
                              : "No milestones completed this month."}
                          </p>
                        )}
                      </div>
                      <div>
                        <h3 className="font-display text-sm font-bold tracking-widest text-ink-900">
                          📔 {bn ? "Diary / Note" : "Diary entries"}
                        </h3>
                        {stats.diary.length ? (
                          <ul className="mt-2 grid gap-2.5">
                            {stats.diary.map((entry) => (
                              <li
                                key={entry.date}
                                className="rounded-2xl bg-ink-900/5 px-3.5 py-2.5"
                              >
                                <p className="text-[11px] font-bold uppercase tracking-wider text-ember-500">
                                  {bnDigits(fmtDate(entry.date, lang), lang)}
                                </p>
                                <p className="mt-0.5 whitespace-pre-wrap break-words text-sm font-semibold text-ink-900/80">
                                  {entry.text}
                                </p>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="mt-2 text-sm font-semibold text-ink-900/60">
                            {bn
                              ? "এই মাসে Diary/Note লেখা নেই।"
                              : "No diary entries this month."}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
