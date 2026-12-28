"use client";
import { use, useEffect, useState } from "react";
import Link from "next/link";
import TopBar from "@/components/TopBar";
import { useLang } from "@/components/Providers";
import { bnDigits, fmtDate, fmtHours } from "@/lib/stats";

export default function SharePage({ params }) {
  const { token } = use(params);
  const { lang } = useLang();
  const bn = lang === "bn";
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      const r = await fetch(`/api/share/${encodeURIComponent(token)}`, {
        cache: "no-store",
      }).catch(() => null);
      const body = r ? await r.json().catch(() => ({})) : {};
      if (!alive) return;
      setLoading(false);
      if (!r || !r.ok) {
        setError(
          body.error ||
            (bn
              ? "এই Share Link-টা কাজ করছে না। Link-টা ঠিক আছে কিনা দেখুন, অথবা মালিক হয়তো Share বন্ধ করে দিয়েছেন।"
              : "This share link does not work. Check the link, or the owner may have turned sharing off."),
        );
        return;
      }
      setData(body);
    })();
    return () => {
      alive = false;
    };
  }, [token]);

  const goals = data?.goals || [];
  const totalMinutes = goals.reduce((s, g) => s + (g.totalMinutes || 0), 0);
  const weekMinutes = goals.reduce((s, g) => s + (g.weekMinutes || 0), 0);

  return (
    <div className="summit-bg relative min-h-screen overflow-x-clip">
      <TopBar />
      <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-8 sm:px-6">
        {loading ? (
          <p className="py-20 text-center font-display text-lg font-bold tracking-widest text-ember-500">
            {bn ? "লোড হচ্ছে…" : "Loading…"}
          </p>
        ) : error ? (
          <section className="panel mx-auto mt-10 max-w-xl rounded-[2rem] p-8 text-center">
            <p className="text-5xl" aria-hidden="true">
              🔗
            </p>
            <h1 className="headline mt-4 text-3xl text-ink-900">
              {bn ? "Link-টা পাওয়া যায়নি" : "Link not found"}
            </h1>
            <p
              role="alert"
              className="mt-3 text-sm font-semibold leading-relaxed text-ink-900/65"
            >
              {error}
            </p>
            <Link
              href="/"
              className="grad-btn mt-6 inline-flex rounded-full px-7 py-3 text-sm font-bold tracking-wide"
            >
              {bn ? "Goal Tracker-এ যান" : "Go to Goal Tracker"} →
            </Link>
          </section>
        ) : (
          <>
            <section className="pitch-art rounded-[2rem] p-6 text-white sm:p-8">
              <div className="relative">
                <span className="sticker bg-ember-500 text-white">
                  ● {bn ? "সবার জন্য খোলা অগ্রগতি" : "Public progress"}
                </span>
                <h1 className="headline mt-5 text-4xl text-white sm:text-6xl">
                  {data.name}{" "}
                  <span className="volt">{bn ? "এর Board" : "'s board"}</span>
                </h1>
                <p className="mt-3 max-w-2xl text-sm font-semibold leading-relaxed text-cream-100/75">
                  {bn
                    ? "এটা শুধু দেখার জন্য। এখানে Note, Diary বা Email-এর মতো ব্যক্তিগত তথ্য নেই।"
                    : "This page is read-only. It contains no notes, diary entries or email address."}
                </p>
                <div className="mt-6 grid grid-cols-3 gap-3">
                  {[
                    ["🎯", bn ? "Goal" : "Goals", bnDigits(goals.length, lang)],
                    [
                      "🔥",
                      bn ? "এই সপ্তাহে" : "This week",
                      bnDigits(fmtHours(weekMinutes, lang), lang),
                    ],
                    [
                      "⏱️",
                      bn ? "মোট কাজ" : "Total work",
                      bnDigits(fmtHours(totalMinutes, lang), lang),
                    ],
                  ].map(([icon, label, value]) => (
                    <div
                      key={label}
                      className="rounded-3xl border border-white/15 bg-white/5 p-4 text-center backdrop-blur"
                    >
                      <p className="text-xl">{icon}</p>
                      <p className="display mt-1 text-2xl text-white">
                        {value}
                      </p>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-cream-100/60">
                        {label}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {goals.map((g, i) => (
                <article
                  key={`${g.title}-${i}`}
                  className="panel overflow-hidden rounded-[2rem]"
                  style={{ borderTop: `6px solid ${g.color || "#FFB25E"}` }}
                >
                  <div className="p-6">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-3xl" aria-hidden="true">
                        {g.icon || "🎯"}
                      </span>
                      {g.category && (
                        <span className="rounded-full bg-volt-400/25 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-ink-800">
                          {g.category}
                        </span>
                      )}
                      {g.archived && (
                        <span className="rounded-full bg-ink-900/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-ink-900/60">
                          {bn ? "Archive করা" : "Archived"}
                        </span>
                      )}
                    </div>
                    <h2 className="headline mt-3 break-words text-2xl text-ink-900">
                      {g.title}
                    </h2>
                    {(g.startDate || g.endDate) && (
                      <p className="mt-1 text-xs font-bold uppercase tracking-wider text-ember-500">
                        {g.startDate
                          ? bnDigits(fmtDate(g.startDate, lang), lang)
                          : "—"}{" "}
                        →{" "}
                        {g.endDate
                          ? bnDigits(fmtDate(g.endDate, lang), lang)
                          : "—"}
                      </p>
                    )}
                    <div className="mt-5 grid grid-cols-2 gap-2.5 text-center">
                      {[
                        [
                          bn ? "দিনের ধারা" : "Day streak",
                          `🔥 ${bnDigits(g.streak || 0, lang)}`,
                        ],
                        [
                          bn ? "এই সপ্তাহে" : "This week",
                          bnDigits(fmtHours(g.weekMinutes || 0, lang), lang),
                        ],
                        [
                          bn ? "মোট কাজ" : "Total work",
                          bnDigits(fmtHours(g.totalMinutes || 0, lang), lang),
                        ],
                        [
                          bn ? "শেষ করা টিক" : "Ticks done",
                          `✓ ${bnDigits(g.doneTicks || 0, lang)}`,
                        ],
                      ].map(([label, value]) => (
                        <div
                          key={label}
                          className="rounded-2xl bg-ink-900/5 px-2 py-3"
                        >
                          <p className="text-base font-bold text-ink-900">
                            {value}
                          </p>
                          <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-ink-900/60">
                            {label}
                          </p>
                        </div>
                      ))}
                    </div>
                    {typeof g.progress === "number" && (
                      <div className="mt-4">
                        <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-ink-900/60">
                          <span>{bn ? "অগ্রগতি" : "Progress"}</span>
                          <span>{bnDigits(`${g.progress}%`, lang)}</span>
                        </div>
                        <div
                          className="mt-1.5 h-3 overflow-hidden rounded-full bg-ink-900/10"
                          role="progressbar"
                          aria-valuenow={g.progress}
                          aria-valuemin={0}
                          aria-valuemax={100}
                        >
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-ink-800 to-volt-400"
                            style={{
                              width: `${Math.max(0, Math.min(100, g.progress))}%`,
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </article>
              ))}
              {!goals.length && (
                <p className="panel rounded-[2rem] p-8 text-center font-semibold text-ink-900/60 sm:col-span-2 lg:col-span-3">
                  {bn
                    ? "এখনো কোনো Goal Share করা হয়নি।"
                    : "No goals have been shared yet."}
                </p>
              )}
            </div>

            <section className="pitch-art mt-8 rounded-[2.5rem] px-6 py-12 text-center text-white sm:px-12">
              <div className="relative">
                <h2 className="headline mx-auto max-w-2xl text-3xl sm:text-5xl">
                  {bn ? (
                    <>
                      নিজের Goal-ও <span className="volt">Track করুন।</span>
                    </>
                  ) : (
                    <>
                      Track your own <span className="volt">goal too.</span>
                    </>
                  )}
                </h2>
                <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-cream-100/75">
                  {bn
                    ? "একটা Goal Fixed করুন, Day by Day টিক দিন, সপ্তাহের Report দেখুন।"
                    : "Fix one goal, tick it off day by day, and read your weekly report."}
                </p>
                <Link
                  href="/signup"
                  className="grad-btn mt-7 inline-flex rounded-full px-8 py-3.5 text-base font-bold tracking-wide"
                >
                  {bn ? "ফ্রি শুরু করুন" : "Start free"} →
                </Link>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
