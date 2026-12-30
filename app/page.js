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
import { fetchMe, peekMe } from "@/lib/session";

export default function Home() {
  const { lang } = useLang();
  const [user, setUser] = useState(null);
  useEffect(() => { const known = peekMe(); if (known) setUser(known); fetchMe().then((u) => setUser(u)).catch(() => {}); }, []);

  const marquee = ["IELTS BAND 8.0", "UNIVERSITY EXAM", "NEW SKILL", "LANGUAGE", "FITNESS", "JOB PREPARATION", "CUSTOM GOAL"];
  const steps = lang === "bn"
    ? [["01", "Goal Fixed করুন", "Template বেছে লক্ষ্য আর শেষ তারিখ ঠিক করুন। IELTS, পরীক্ষা, Skill — যেকোনো Goal।"], ["02", "Day by Day টিক দিন", "প্রতিদিনের কাজ শেষ করে টিক দিন, মিনিট লিখুন, ছোট্ট Note রাখুন।"], ["03", "Report দেখুন ও জয় করুন", "সপ্তাহে কত ঘণ্টা, আগের সপ্তাহের সঙ্গে তুলনা, Milestone আর Badge।"]]
    : [["01", "Fix your goal", "Pick a template, set the target and end date. IELTS, exams, skills — any goal."], ["02", "Tick every day", "Finish today's blocks, tick them off, log minutes and a short note."], ["03", "Read the report & climb", "Weekly hours vs last week, milestones and achievement badges."]];

  return (
    <div className="min-h-screen bg-cream-100">
      <TopBar user={user} />
      <section className="bg-cream-100" data-hero="compact">
        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-3.5 px-4 py-4 sm:px-6 md:grid-cols-[1.05fr_0.95fr] md:py-7">
          <div className="min-w-0 text-center md:text-left">
            <p className="sticker animate-fade-up hidden bg-[#E9F4C4] text-[#0B362A] sm:inline-flex">● {lang === "bn" ? "Floodlights on · প্রতিদিন" : "Floodlights on · Every day"}</p>
            <h1 className={`headline animate-fade-up mt-3 leading-[1.08] text-[#101412] ${lang === "bn" ? "text-[1.65rem] sm:text-3xl lg:text-[2.5rem]" : "text-[1.75rem] sm:text-3xl lg:text-[2.6rem]"}`}>
              {lang === "bn" ? (
                <>লক্ষ্য <span className="volt">Fixed.</span> <span className="volt">প্রতিদিন</span> টিক।<br />চূড়া <span className="volt">আপনার।</span></>
              ) : (
                <>Fix it. <span className="volt">Tick it.</span><br /><span className="text-[#0B362A]">Climb daily.</span></>
              )}
            </h1>
            <p className="animate-fade-up-delay mx-auto mt-1.5 max-w-md text-[13px] sm:text-sm leading-snug text-ink-900/60 md:mx-0">
              {lang === "bn"
                ? "একটা Goal Fixed করুন, প্রতিদিন টিক দিন — সপ্তাহের ঘণ্টা আর অগ্রগতি Report-এ দেখুন।"
                : "Fix one goal, tick it daily — see your weekly hours and progress in the report."}
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-4 text-[11px] font-bold text-ink-900/70 md:justify-start">
              <span><span className="display text-base text-[#0B362A]">{bnDigits(7, lang)}</span> {lang === "bn" ? "Template" : "templates"}</span>
              <span><span className="display text-base text-[#0B362A]">{lang === "bn" ? `${bnDigits(24, lang)} ঘণ্টা` : "24 hours"}</span> {lang === "bn" ? "সপ্তাহে" : "per week"}</span>
              <span><span className="display text-base text-volt-400">{bnDigits(0, lang)}</span> {lang === "bn" ? "দিন বাদ" : "days skipped"}</span>
            </div>
          </div>
          <div className="min-w-0">
            <div className="animate-fade-up-delay mx-auto w-full max-w-xl rounded-3xl border border-[#0B362A]/20 bg-[#0B362A] p-3 shadow-2xl">
              <p className="px-1 text-xs font-bold uppercase tracking-[0.14em] text-[#DDF491]">
                {lang === "bn" ? "Quick Goal Finder" : "Quick goal finder"}
              </p>
              <div className="mt-2 flex flex-wrap justify-center gap-1.5 px-1">
                {TEMPLATES.map((tpl) => (
                  <Link key={tpl.key} href={user ? "/dashboard" : "/signup"} className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white transition hover:bg-[#DDF491] hover:text-[#0B362A]">
                    {tpl.icon} {lang === "bn" ? tpl.titleBn : tpl.titleEn}
                  </Link>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap justify-center gap-2.5 px-1">
                <Link href={user ? "/dashboard" : "/signup"} className="grad-btn rounded-full px-5 py-2 text-[13px] font-bold tracking-wide">
                  {user ? t(lang, "dashboard") : t(lang, "signup")} →
                </Link>
                {!user && (
                  <Link href="/login" className="rounded-full border border-ink-900/20 bg-cream-50 px-5 py-2 text-[13px] font-bold text-ink-900 transition hover:border-ink-900">
                    {t(lang, "login")}
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
        <div className="relative overflow-hidden border-t border-[#0B362A]/10 bg-[#E9F4C4]/60 py-1.5">
          <div className="marquee-track">
            {[0, 1].map((copy) => (
              <div key={copy} className="flex shrink-0 items-center" aria-hidden={copy === 1}>
                {marquee.map((word) => (
                  <span key={`${copy}-${word}`} className="display flex items-center gap-8 whitespace-nowrap pr-8 text-xs text-[#0B362A]/70">
                    {word} <span className="text-volt-400" aria-hidden="true">✦</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-7 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-ember-500">{lang === "bn" ? "আজকের Board" : "Today's board"}</p>
            <h2 className="headline mt-1.5 text-3xl text-ink-900 sm:text-3xl">
              {lang === "bn" ? "কোন পাহাড় জয় করবেন?" : "Which peak is yours?"}
            </h2>
          </div>
          <Link href={user ? "/dashboard" : "/signup"} className="ghost-btn rounded-full px-5 py-2.5 text-sm font-bold">
            {lang === "bn" ? "সব Goal দেখুন" : "View all goals"} →
          </Link>
        </div>
        <div className="mt-4">
          <GoalStrip lang={lang} user={user} />
        </div>
      </section>


      <section className="mx-auto w-full max-w-7xl px-4 pb-14 sm:px-6">
        <div className="pitch-art rounded-3xl px-6 py-8 text-white sm:px-10">
          <div className="relative flex flex-wrap items-center justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-ember-500">VersityReport · {lang === "bn" ? "ফ্রি, Sign-up লাগবে না" : "Free, no sign-up"}</p>
              <h2 className="headline mt-2 text-2xl sm:text-3xl">
                {lang === "bn" ? "কভার পেজ, CV বা CGPA হিসাব দরকার?" : "Need a cover page, CV or CGPA calculation?"}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-cream-100/75">
                {lang === "bn" ? "VersityReport-এ ফ্রি বানান — Cover Page, CV, CGPA, Application আর Reference, এক জায়গায়।" : "Make it free on VersityReport — cover pages, CVs, CGPA, applications and references in one place."}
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
        <h2 className="headline mt-2 text-3xl text-ink-900 sm:text-3xl">{lang === "bn" ? "Match Board-এর মতো সাজানো" : "Built like a match board"}</h2>
        <div className="mt-6">
          <FeatureStrip lang={lang} />
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 pb-20 sm:px-6">
        <div className="grid gap-5 md:grid-cols-3">
          {steps.map(([num, title, sub]) => (
            <div key={num} className="relative overflow-hidden rounded-3xl border border-ink-900/10 bg-cream-50 p-5">
              <span className="display absolute -right-2 -top-4 text-8xl text-ink-900/5">{bnDigits(num, lang)}</span>
              <span className="sticker relative bg-ink-900 text-volt-300">Step {bnDigits(num, lang)}</span>
              <h3 className="headline relative mt-5 text-2xl text-ink-900">{title}</h3>
              <p className="relative mt-2 text-sm leading-relaxed text-ink-900/60">{sub}</p>
            </div>
          ))}
        </div>
        <div className="pitch-art mt-14 rounded-[1.75rem] px-6 py-14 text-center text-white sm:px-12">
          <div className="relative">
            <p className="sticker bg-ember-500 text-white">{lang === "bn" ? "আজই প্রথম ধাপ" : "First step today"}</p>
            <h2 className="headline mx-auto mt-6 max-w-2xl text-3xl sm:text-3xl">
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
