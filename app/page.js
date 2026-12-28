"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import TopBar from "@/components/TopBar";
import FeatureStrip from "@/components/FeatureStrip";
import GoalStrip from "@/components/GoalStrip";
import { useLang } from "@/components/Providers";
import { t } from "@/lib/i18n";
import { TEMPLATES } from "@/lib/templates";
import { bnDigits } from "@/lib/stats";

function PreviewCard({ lang }) {
  const bars = [55, 42, 70, 62, 88, 76, 38];
  const days = lang === "bn" ? ["রবি", "সোম", "মঙ্গল", "বুধ", "বৃহঃ", "শুক্র", "শনি"] : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const ring = 2 * Math.PI * 34;
  return (
    <article className="group relative mx-auto w-full max-w-[27.5rem] min-w-0 overflow-hidden rounded-[1.5rem] border border-ink-900/10 bg-cream-50 shadow-[0_20px_44px_-26px_rgba(7,19,13,0.55)] transition duration-300 hover:-translate-y-1.5">
      <div className="pitch-art relative h-28 text-white sm:h-32">
        <div className="relative flex h-full flex-col p-4">
          <div className="flex items-start justify-between gap-3">
            <span className="sticker bg-volt-400 text-ink-900">🎓 IELTS Band {bnDigits("8.0", lang)}</span>
            <span className="rounded-full bg-cream-50/95 px-3 py-1 text-xs font-bold text-ink-900">★ {bnDigits("72%", lang)} {t(lang, "todayTotal")}</span>
          </div>
          <div className="mt-auto flex items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-volt-300">
                {lang === "bn" ? "আজকের অভিযান · Live" : "Today's expedition · Live"}
              </p>
              <p className="display mt-1 text-xl text-white">🔥 {bnDigits(12, lang)} {t(lang, "streak")}</p>
            </div>
            <p className="shrink-0 rounded-2xl bg-ember-500 px-3 py-2 text-center leading-none text-white shadow-lg">
              <span className="block text-base font-bold">{lang === "bn" ? `${bnDigits("18.5", lang)} ঘণ্টা` : "18.5 hours"}</span>
              <span className="mt-0.5 block text-[10px] font-bold uppercase tracking-widest">{t(lang, "thisWeek")}</span>
            </p>
          </div>
        </div>
      </div>
      <div className="p-3.5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative h-16 w-16 shrink-0">
            <svg viewBox="0 0 84 84" className="h-16 w-16 -rotate-90">
              <circle cx="42" cy="42" r="34" fill="none" stroke="rgba(7,19,13,0.10)" strokeWidth="9" />
              <circle cx="42" cy="42" r="34" fill="none" stroke="#6FCF97" strokeWidth="9" strokeLinecap="round" strokeDasharray={ring} strokeDashoffset={ring * 0.28} />
            </svg>
            <div className="absolute inset-0 grid place-items-center text-center">
              <div>
                <p className="display text-base text-ink-900">{bnDigits("72%", lang)}</p>
                <p className="text-[10px] font-bold uppercase tracking-wider text-ink-900/50">{t(lang, "todayTotal")}</p>
              </div>
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <div className="grid gap-1.5 text-[13px]">
              {[["Grammar · 35m", true], ["Listening · 45m", true], ["Writing · 55m", false]].map(([name, done]) => (
                <p key={name} className="flex items-center gap-2 font-bold text-ink-900/80">
                  <span className={`grid h-5 w-5 place-items-center rounded-md text-[11px] font-bold ${done ? "bg-volt-400 text-ink-900" : "border-2 border-ink-900/20 text-transparent"}`}>✓</span>
                  <span className={done ? "line-through opacity-55" : ""}>{bnDigits(name, lang)}</span>
                </p>
              ))}
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2 text-[11px] font-bold text-ink-900/70">
              <span className="rounded-full bg-ink-900/5 px-3 py-1">{lang === "bn" ? `${bnDigits(4, lang)} ঘণ্টা / দিন` : "4 hours / day"}</span>
              <span className="rounded-full bg-volt-400/25 px-3 py-1 text-ink-800">✓ {t(lang, "weekly")}</span>
            </div>
          </div>
        </div>
        <div className="mt-3 rounded-3xl bg-ink-900/5 p-3">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-ink-900/50">📊 {t(lang, "report")}</p>
            <p className="display text-lg text-ink-900">{bnDigits("18.5", lang)} {t(lang, "hours")}</p>
          </div>
          <div className="mt-2 flex h-10 items-end gap-2">
            {bars.map((h, i) => (
              <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                <div className={`bar-grow w-full rounded-t-lg ${i === 4 ? "bg-ember-500" : "bg-gradient-to-t from-ink-800 to-volt-400"}`} style={{ height: `${h}%`, animationDelay: `${i * 0.08}s` }} />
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
        
        <div className="relative mx-auto grid w-full max-w-7xl items-center gap-8 px-4 pb-10 pt-8 sm:px-6 md:pb-12 md:pt-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-10">
          <div className="min-w-0">
            <p className="sticker animate-fade-up bg-ember-500 text-white">● {lang === "bn" ? "Floodlights on · প্রতিদিন" : "Floodlights on · Every day"}</p>
            <h1 className={`headline animate-fade-up mt-4 max-w-3xl leading-[1.04] text-white ${lang === "bn" ? "text-[2.3rem] sm:text-5xl lg:text-[3.15rem]" : "text-[2.55rem] sm:text-6xl lg:text-[3.7rem] xl:text-[4rem]"}`}>
              {lang === "bn" ? (
                <>লক্ষ্য <span className="volt">Fixed.</span> <span className="volt">প্রতিদিন</span> টিক।<br />চূড়া <span className="volt">আপনার।</span></>
              ) : (
                <>Fix it. <span className="volt">Tick it.</span><br /><span className="outline-text">Climb daily.</span></>
              )}
            </h1>
            <p className="animate-fade-up-delay mt-4 max-w-lg text-[15px] leading-relaxed text-cream-100/80">
              {lang === "bn"
                ? "একটা নির্দিষ্ট Goal Fixed করুন, তারপর Day by Day টিক দিন। সপ্তাহে কত ঘণ্টা কাজ করলেন, কোন Goal-এ কতটা এগোলেন — Report-এ সব চোখের সামনে।"
                : "Fix one goal, tick it off day by day, and see exactly how many hours you worked each week and how far each goal has climbed."}
            </p>
            <div className="animate-fade-up-delay mt-6 max-w-xl rounded-[1.75rem] border border-white/15 bg-cream-50 p-4 shadow-2xl">
              <p className="px-1 text-xs font-bold uppercase tracking-[0.14em] text-ink-900/50">
                {lang === "bn" ? "Quick Goal Finder" : "Quick goal finder"}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5 px-1">
                {TEMPLATES.map((tpl) => (
                  <Link key={tpl.key} href={user ? "/dashboard" : "/signup"} className="rounded-full bg-ink-900/5 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-ink-900/70 transition hover:bg-volt-400 hover:text-ink-900">
                    {tpl.icon} {lang === "bn" ? tpl.titleBn : tpl.titleEn}
                  </Link>
                ))}
              </div>
              <div className="mt-3.5 flex flex-wrap gap-2.5 px-1">
                <Link href={user ? "/dashboard" : "/signup"} className="grad-btn rounded-full px-6 py-2.5 text-sm font-bold tracking-wide">
                  {user ? t(lang, "dashboard") : t(lang, "signup")} →
                </Link>
                {!user && (
                  <Link href="/login" className="rounded-full border border-ink-900/20 bg-cream-50 px-6 py-2.5 text-sm font-bold text-ink-900 transition hover:border-ink-900">
                    {t(lang, "login")}
                  </Link>
                )}
              </div>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-5 text-xs font-bold text-cream-100/70">
              <span><span className="display text-xl text-white">{bnDigits(7, lang)}</span> {lang === "bn" ? "Template" : "templates"}</span>
              <span><span className="display text-xl text-white">{lang === "bn" ? `${bnDigits(24, lang)} ঘণ্টা` : "24 hours"}</span> {lang === "bn" ? "সপ্তাহে" : "per week"}</span>
              <span><span className="display text-xl text-volt-400">{bnDigits(0, lang)}</span> {lang === "bn" ? "দিন বাদ" : "days skipped"}</span>
            </div>
          </div>
          <div className="animate-fade-up-delay min-w-0">
            <PreviewCard lang={lang} />
          </div>
        </div>
        <div className="relative overflow-hidden border-t border-white/10 bg-ink-950/60 py-2">
          <div className="marquee-track">
            {[0, 1].map((copy) => (
              <div key={copy} className="flex shrink-0 items-center" aria-hidden={copy === 1}>
                {marquee.map((word) => (
                  <span key={`${copy}-${word}`} className="display flex items-center gap-8 whitespace-nowrap pr-8 text-xs text-cream-100/60">
                    {word} <span className="text-volt-400" aria-hidden="true">✦</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-ember-500">{lang === "bn" ? "আজকের Board" : "Today's board"}</p>
            <h2 className="headline mt-2 text-4xl text-ink-900 sm:text-5xl">
              {lang === "bn" ? "কোন পাহাড় জয় করবেন?" : "Which peak is yours?"}
            </h2>
          </div>
          <Link href={user ? "/dashboard" : "/signup"} className="ghost-btn rounded-full px-5 py-2.5 text-sm font-bold">
            {lang === "bn" ? "সব Goal দেখুন" : "View all goals"} →
          </Link>
        </div>
        <div className="mt-6">
          <GoalStrip lang={lang} user={user} />
        </div>
      </section>


      <section className="mx-auto w-full max-w-7xl px-4 pb-14 sm:px-6">
        <div className="pitch-art rounded-[2rem] px-6 py-8 text-white sm:px-10">
          <div className="relative flex flex-wrap items-center justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-ember-400">VersityReport · {lang === "bn" ? "ফ্রি, Sign-up লাগবে না" : "Free, no sign-up"}</p>
              <h2 className="headline mt-2 text-2xl sm:text-3xl">
                {lang === "bn" ? "কভার পেজ, CV বা CGPA হিসাব দরকার?" : "Need a cover page, CV or CGPA calculation?"}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-cream-100/75">
                {lang === "bn" ? "VersityReport-এ ফ্রি বানান — Cover Page, CV, CGPA আর PDF Tools, এক জায়গায়।" : "Make it free on VersityReport — cover pages, CVs, CGPA and PDF tools in one place."}
              </p>
            </div>
            <a href="https://all-in-one-eight-pied.vercel.app/" target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center gap-2 rounded-full bg-volt-400 px-7 py-3.5 text-base font-bold text-white shadow-glow transition hover:-translate-y-0.5">
              {lang === "bn" ? "VersityReport খুলুন" : "Open VersityReport"} <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 pb-14 sm:px-6">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-ember-500">{lang === "bn" ? "কেন Goal Tracker" : "Why Goal Tracker"}</p>
        <h2 className="headline mt-2 text-4xl text-ink-900 sm:text-5xl">{lang === "bn" ? "Match Board-এর মতো সাজানো" : "Built like a match board"}</h2>
        <div className="mt-6">
          <FeatureStrip lang={lang} />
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
            <Link href={user ? "/dashboard" : "/signup"} className="grad-btn mt-8 inline-flex rounded-full px-8 py-3.5 text-base font-bold tracking-wide">
              {user ? t(lang, "dashboard") : t(lang, "signup")} →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
