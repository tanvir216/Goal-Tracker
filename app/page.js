"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import TopBar from "@/components/TopBar";
import { useLang } from "@/components/Providers";
import { t } from "@/lib/i18n";
import { TEMPLATES } from "@/lib/templates";
import { bnDigits } from "@/lib/stats";

function PreviewCard({ lang }) {
  const bars = [38, 55, 42, 70, 62, 88, 76];
  const days = lang === "bn" ? ["শনি", "রবি", "সোম", "মঙ্গল", "বুধ", "বৃহঃ", "শুক্র"] : ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];
  const ring = 2 * Math.PI * 34;
  return (
    <article className="group relative w-full min-w-0 overflow-hidden rounded-[2rem] border border-ink-900/10 bg-cream-50 shadow-[0_24px_50px_-28px_rgba(7,19,13,0.55)] transition duration-300 hover:-translate-y-1.5">
      <div className="pitch-art relative h-52 text-white">
        <div className="relative flex h-full flex-col p-5">
          <div className="flex items-start justify-between gap-3">
            <span className="sticker bg-volt-400 text-ink-900">🎓 IELTS Band {bnDigits("8.0", lang)}</span>
            <span className="rounded-full bg-cream-50/95 px-3 py-1 text-xs font-black text-ink-900">★ {bnDigits("72%", lang)} {t(lang, "todayTotal")}</span>
          </div>
          <div className="mt-auto flex items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.25em] text-volt-300">
                {lang === "bn" ? "আজকের অভিযান · Live" : "Today's expedition · Live"}
              </p>
              <p className="display mt-1 text-2xl text-white">🔥 {bnDigits(12, lang)} {t(lang, "streak")}</p>
            </div>
            <p className="shrink-0 rotate-[-2deg] rounded-2xl bg-ember-500 px-3 py-2 text-center leading-none text-white shadow-lg">
              <span className="block text-base font-black">{bnDigits("18.5h", lang)}</span>
              <span className="mt-0.5 block text-[10px] font-bold uppercase tracking-widest">{t(lang, "thisWeek")}</span>
            </p>
          </div>
        </div>
      </div>
      <div className="p-5">
        <div className="flex flex-wrap items-center gap-5">
          <div className="relative h-24 w-24 shrink-0">
            <svg viewBox="0 0 84 84" className="h-24 w-24 -rotate-90">
              <circle cx="42" cy="42" r="34" fill="none" stroke="rgba(7,19,13,0.10)" strokeWidth="9" />
              <circle cx="42" cy="42" r="34" fill="none" stroke="#a8e61e" strokeWidth="9" strokeLinecap="round" strokeDasharray={ring} strokeDashoffset={ring * 0.28} />
            </svg>
            <div className="absolute inset-0 grid place-items-center text-center">
              <div>
                <p className="display text-xl text-ink-900">{bnDigits("72%", lang)}</p>
                <p className="text-[10px] font-bold uppercase tracking-wider text-ink-900/50">{t(lang, "todayTotal")}</p>
              </div>
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <div className="grid gap-2 text-sm">
              {[["Grammar · 35m", true], ["Listening · 45m", true], ["Writing · 55m", false]].map(([name, done]) => (
                <p key={name} className="flex items-center gap-2 font-bold text-ink-900/80">
                  <span className={`grid h-6 w-6 place-items-center rounded-lg text-[11px] font-black ${done ? "bg-volt-400 text-ink-900" : "border-2 border-ink-900/20 text-transparent"}`}>✓</span>
                  <span className={done ? "line-through opacity-55" : ""}>{bnDigits(name, lang)}</span>
                </p>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold text-ink-900/70">
              <span className="rounded-full bg-ink-900/5 px-3 py-1">{bnDigits("4h", lang)} / {lang === "bn" ? "দিন" : "day"}</span>
              <span className="rounded-full bg-volt-400/25 px-3 py-1 text-ink-800">✓ {t(lang, "weekly")}</span>
            </div>
          </div>
        </div>
        <div className="mt-5 rounded-3xl bg-ink-900/5 p-4">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-ink-900/50">📊 {t(lang, "report")}</p>
            <p className="display text-lg text-ink-900">{bnDigits("18.5", lang)} {t(lang, "hours")}</p>
          </div>
          <div className="mt-3 flex h-24 items-end gap-2">
            {bars.map((h, i) => (
              <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                <div className={`bar-grow w-full rounded-t-lg ${i === 5 ? "bg-ember-500" : "bg-gradient-to-t from-ink-800 to-volt-400"}`} style={{ height: `${h}%`, animationDelay: `${i * 0.08}s` }} />
                <span className="text-[10px] font-bold text-ink-900/50">{days[i]}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}

export default function Home() {
  const { lang } = useLang();
  const [user, setUser] = useState(null);
  useEffect(() => { fetch("/api/auth/me").then((r) => r.json()).then((d) => setUser(d.user)).catch(() => {}); }, []);

  const marquee = ["IELTS BAND 8.0", "UNIVERSITY EXAM", "NEW SKILL", "LANGUAGE", "FITNESS", "JOB PREPARATION", "CUSTOM GOAL"];
  const steps = lang === "bn"
    ? [["01", "Goal Fixed করুন", "Template বেছে লক্ষ্য আর শেষ তারিখ ঠিক করুন। IELTS, পরীক্ষা, Skill — যেকোনো Goal।"], ["02", "Day by Day টিক দিন", "প্রতিদিনের কাজ শেষ করে টিক দিন, মিনিট লিখুন, ছোট্ট Note রাখুন।"], ["03", "Report দেখুন ও জয় করুন", "সপ্তাহে কত ঘণ্টা, আগের সপ্তাহের সঙ্গে তুলনা, Milestone আর Badge।"]]
    : [["01", "Fix your goal", "Pick a template, set the target and end date. IELTS, exams, skills — any goal."], ["02", "Tick every day", "Finish today's blocks, tick them off, log minutes and a short note."], ["03", "Read the report & climb", "Weekly hours vs last week, milestones and achievement badges."]];

  return (
    <div className="min-h-screen bg-cream-100">
      <TopBar user={user} />
      <section className="pitch-art text-white">
        <div className="pitch-halfway hidden lg:block" />
        <div className="relative mx-auto grid w-full max-w-7xl items-center gap-12 px-4 pb-14 pt-14 sm:px-6 md:pb-20 md:pt-20 lg:grid-cols-[1.15fr_1fr]">
          <div className="min-w-0">
            <p className="sticker animate-fade-up bg-ember-500 text-white">● {lang === "bn" ? "Floodlights on · প্রতিদিন" : "Floodlights on · Every day"}</p>
            <h1 className="headline animate-fade-up mt-6 max-w-4xl text-5xl text-white sm:text-7xl xl:text-8xl">
              {lang === "bn" ? (
                <>লক্ষ্য <span className="volt">Fixed.</span><br /><span className="outline-text">প্রতিদিন</span> টিক।<br />চূড়া <span className="volt">আপনার।</span></>
              ) : (
                <>Fix it.<br /><span className="volt">Tick it.</span><br /><span className="outline-text">Climb daily.</span></>
              )}
            </h1>
            <p className="animate-fade-up-delay mt-6 max-w-xl text-base leading-relaxed text-cream-100/80 md:text-lg">
              {lang === "bn"
                ? "একটা নির্দিষ্ট Goal Fixed করুন, তারপর Day by Day টিক দিন। সপ্তাহে কত ঘণ্টা কাজ করলেন, কোন Goal-এ কতটা এগোলেন — Report-এ সব চোখের সামনে।"
                : "Fix one goal, tick it off day by day, and see exactly how many hours you worked each week and how far each goal has climbed."}
            </p>
            <div className="animate-fade-up-delay mt-9 max-w-2xl rounded-[2rem] border border-white/15 bg-cream-50 p-4 shadow-2xl sm:p-5">
              <p className="px-1 text-xs font-extrabold uppercase tracking-[0.25em] text-ink-900/50">
                {lang === "bn" ? "Quick Goal Finder" : "Quick goal finder"}
              </p>
              <div className="mt-3 flex flex-wrap gap-2 px-1">
                {TEMPLATES.map((tpl) => (
                  <Link key={tpl.key} href={user ? "/dashboard" : "/signup"} className="rounded-full bg-ink-900/5 px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wide text-ink-900/70 transition hover:bg-volt-400 hover:text-ink-900">
                    {tpl.icon} {lang === "bn" ? tpl.titleBn : tpl.titleEn}
                  </Link>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap gap-3 px-1 pb-1">
                <Link href={user ? "/dashboard" : "/signup"} className="grad-btn rounded-full px-7 py-3.5 text-base font-extrabold uppercase tracking-wide">
                  {user ? t(lang, "goals") : t(lang, "signup")} →
                </Link>
                {!user && (
                  <Link href="/login" className="rounded-full border border-ink-900/20 bg-cream-50 px-7 py-3.5 text-base font-bold text-ink-900 transition hover:border-ink-900">
                    {t(lang, "login")}
                  </Link>
                )}
              </div>
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-6 text-sm font-bold text-cream-100/70">
              <span><span className="display text-2xl text-white">{bnDigits(7, lang)}</span> {lang === "bn" ? "Template" : "templates"}</span>
              <span><span className="display text-2xl text-white">{bnDigits("24h", lang)}</span> {lang === "bn" ? "সপ্তাহে" : "per week"}</span>
              <span><span className="display text-2xl text-volt-400">{bnDigits(0, lang)}</span> {lang === "bn" ? "দিন বাদ" : "days skipped"}</span>
            </div>
          </div>
          <div className="animate-fade-up-delay min-w-0">
            <PreviewCard lang={lang} />
          </div>
        </div>
        <div className="relative overflow-hidden border-t border-white/10 bg-ink-950/60 py-3">
          <div className="marquee-track">
            {[0, 1].map((copy) => (
              <div key={copy} className="flex shrink-0 items-center" aria-hidden={copy === 1}>
                {marquee.map((word) => (
                  <span key={`${copy}-${word}`} className="display flex items-center gap-8 whitespace-nowrap pr-8 text-sm text-cream-100/60">
                    {word} <span className="text-volt-400" aria-hidden="true">✦</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.3em] text-ember-500">{lang === "bn" ? "আজকের Board" : "Today's board"}</p>
            <h2 className="headline mt-2 text-4xl text-ink-900 sm:text-5xl">
              {lang === "bn" ? "কোন পাহাড় জয় করবেন?" : "Which peak is yours?"}
            </h2>
          </div>
          <Link href={user ? "/dashboard" : "/signup"} className="ghost-btn rounded-full px-5 py-2.5 text-sm font-bold">
            {lang === "bn" ? "সব Goal দেখুন" : "View all goals"} →
          </Link>
        </div>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {TEMPLATES.map((tpl) => (
            <article key={tpl.key} className="group relative overflow-hidden rounded-[2rem] border border-ink-900/10 bg-cream-50 shadow-[0_24px_50px_-28px_rgba(7,19,13,0.55)] transition duration-300 hover:-translate-y-1.5 hover:shadow-[0_34px_60px_-28px_rgba(7,19,13,0.65)]">
              <div className="pitch-art relative h-44 text-white">
                <span className="absolute -right-3 -top-8 select-none text-[8rem] opacity-20 transition duration-500 group-hover:scale-110" aria-hidden="true">{tpl.icon}</span>
                <div className="relative flex h-full flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <span className="sticker bg-volt-400 text-ink-900">{tpl.icon} {tpl.key}</span>
                    <span className="rounded-full bg-cream-50/95 px-3 py-1 text-xs font-black text-ink-900">★ {bnDigits(tpl.blocks().length, lang)} {lang === "bn" ? "কাজ/দিন" : "blocks/day"}</span>
                  </div>
                  <div className="mt-auto flex items-end justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-extrabold uppercase tracking-[0.25em] text-volt-300">{lang === "bn" ? "Day by Day" : "Day by day"}</p>
                      <h3 className="display mt-1 truncate text-xl text-white">{lang === "bn" ? tpl.titleBn : tpl.titleEn}</h3>
                    </div>
                    <p className="shrink-0 rotate-[-2deg] rounded-2xl bg-ember-500 px-3 py-2 text-center leading-none text-white shadow-lg">
                      <span className="block text-base font-black">{bnDigits(`${Math.round(tpl.blocks().reduce((s, b) => s + b.minutes, 0) / 6) / 10}h`, lang)}</span>
                      <span className="mt-0.5 block text-[10px] font-bold uppercase tracking-widest">{lang === "bn" ? "প্রতিদিন" : "per day"}</span>
                    </p>
                  </div>
                </div>
              </div>
              <div className="p-5">
                <p className="min-h-10 text-sm leading-relaxed text-ink-900/60">{lang === "bn" ? tpl.descBn : tpl.descEn}</p>
                <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold text-ink-900/70">
                  {tpl.blocks().slice(0, 3).map((b) => (
                    <span key={b.title} className="rounded-full bg-volt-400/25 px-3 py-1 text-ink-800">✓ {b.title}</span>
                  ))}
                </div>
                <Link href={user ? "/dashboard" : "/signup"} className="btn-dark mt-5 w-full px-5 py-3 text-sm">
                  <span>{lang === "bn" ? "শুরু করুন" : "Start climbing"}</span>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-volt-400 font-black text-ink-900 transition group-hover:translate-x-1">→</span>
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6">
        <p className="text-xs font-extrabold uppercase tracking-[0.3em] text-ember-500">{lang === "bn" ? "কেন Goal Tracker" : "Why Goal Tracker"}</p>
        <h2 className="headline mt-2 text-4xl text-ink-900 sm:text-5xl">{lang === "bn" ? "Match Board-এর মতো সাজানো" : "Built like a match board"}</h2>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          <div className="pitch-art rounded-[2rem] p-8 text-white md:col-span-2">
            <div className="relative">
              <span className="sticker bg-volt-400 text-ink-900">{lang === "bn" ? "সাপ্তাহিক Report" : "Weekly report"}</span>
              <h3 className="headline mt-5 max-w-md text-3xl sm:text-4xl">
                {lang === "bn" ? "এই সপ্তাহে কত ঘণ্টা? আগের সপ্তাহের চেয়ে বেশি?" : "How many hours this week? More than last week?"}
              </h3>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-cream-100/75">
                {lang === "bn"
                  ? "প্রতিদিনের টিক থেকে সপ্তাহের মোট ঘণ্টা, Goal অনুযায়ী ভাগ, সেরা দিন আর আগের সপ্তাহের সঙ্গে তুলনা — সব এক Report-এ, Copy করে Share-ও করা যায়।"
                  : "Daily ticks become weekly totals, a per-goal split, your best day and a last-week comparison — one report you can copy and share."}
              </p>
            </div>
          </div>
          <div className="rounded-[2rem] bg-volt-400 p-8 text-ink-900">
            <p className="display text-5xl">🔥 {bnDigits(12, lang)}</p>
            <h3 className="headline mt-3 text-2xl">{lang === "bn" ? "দিনের ধারা" : "Day streak"}</h3>
            <p className="mt-2 text-sm font-semibold leading-relaxed text-ink-900/70">
              {lang === "bn" ? "Streak, Heatmap আর Badge — ধারা ভাঙতে মন চাইবে না।" : "Streaks, a heatmap and badges make the chain hard to break."}
            </p>
          </div>
          <div className="panel rounded-[2rem] p-8">
            <p className="display text-4xl text-ember-500">⏱️ {bnDigits("25m", lang)}</p>
            <h3 className="headline mt-3 text-2xl text-ink-900">{lang === "bn" ? "Focus Timer" : "Focus timer"}</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-900/60">
              {lang === "bn" ? `${bnDigits("15, 25, 45", lang)} বা ${bnDigits(60, lang)} মিনিটের Timer চালিয়ে মন দিয়ে কাজ করুন।` : "Run a 15, 25, 45 or 60 minute timer and work with focus."}
            </p>
          </div>
          <div className="panel rounded-[2rem] p-8">
            <p className="display text-4xl text-ink-900">🎓 {bnDigits("8.0", lang)}</p>
            <h3 className="headline mt-3 text-2xl text-ink-900">{lang === "bn" ? "IELTS অংশ" : "IELTS section"}</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-900/60">
              {lang === "bn" ? "Score, দুর্বল Skill, Grammar, Vocabulary, Error Log আর Roadmap।" : "Scores, weakest skills, grammar, vocabulary, error log and roadmap."}
            </p>
          </div>
          <div className="rounded-[2rem] bg-ember-500 p-8 text-white">
            <p className="display text-4xl">{lang === "bn" ? "দুই ভাষা" : "BN / EN"}</p>
            <h3 className="headline mt-3 text-2xl">{lang === "bn" ? "বাংলা ও English" : "Bangla & English"}</h3>
            <p className="mt-2 text-sm font-semibold leading-relaxed text-white/85">
              {lang === "bn" ? "এক Click-এ ভাষা বদলান, পছন্দ Browser-এ Save থাকে।" : "Switch language in one click; your choice is saved in the browser."}
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 pb-20 sm:px-6">
        <div className="grid gap-5 md:grid-cols-3">
          {steps.map(([num, title, sub]) => (
            <div key={num} className="relative overflow-hidden rounded-[2rem] border border-ink-900/10 bg-cream-50 p-8">
              <span className="display absolute -right-2 -top-4 text-8xl text-ink-900/5">{bnDigits(num, lang)}</span>
              <span className="sticker relative bg-ink-900 text-volt-300">Step {bnDigits(num, lang)}</span>
              <h3 className="headline relative mt-5 text-2xl text-ink-900">{title}</h3>
              <p className="relative mt-2 text-sm leading-relaxed text-ink-900/60">{sub}</p>
            </div>
          ))}
        </div>
        <div className="pitch-art mt-14 rounded-[2.5rem] px-6 py-14 text-center text-white sm:px-12">
          <div className="relative">
            <p className="sticker bg-ember-500 text-white">{lang === "bn" ? "আজই প্রথম ধাপ" : "First step today"}</p>
            <h2 className="headline mx-auto mt-6 max-w-2xl text-4xl sm:text-6xl">
              {lang === "bn" ? <>খালি দিন? <span className="volt">Board ভরুন।</span></> : <>Empty days? <span className="volt">Fill the board.</span></>}
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-cream-100/75 md:text-base">{t(lang, "guestNote")}</p>
            <Link href={user ? "/dashboard" : "/signup"} className="grad-btn mt-8 inline-flex rounded-full px-8 py-3.5 text-base font-extrabold uppercase tracking-wide">
              {user ? t(lang, "goals") : t(lang, "signup")} →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
