"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import TopBar from "@/components/TopBar";
import { useLang } from "@/components/Providers";
import { t } from "@/lib/i18n";
import { TEMPLATES } from "@/lib/templates";

function PreviewPanel({ lang }) {
  const bars = [38, 55, 42, 70, 62, 88, 76];
  const days = lang === "bn" ? ["শনি", "রবি", "সোম", "মঙ্গল", "বুধ", "বৃহঃ", "শুক্র"] : ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];
  const ring = 2 * Math.PI * 34;
  return (
    <div className="glass-panel floaty relative w-full min-w-0 rounded-[2rem] p-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="pulse-dot h-2.5 w-2.5 rounded-full bg-lime-400" />
        <p className="text-xs font-black uppercase tracking-[0.22em] text-lime-200">
          {lang === "bn" ? "আজকের অভিযান · Live" : "Today's expedition · Live"}
        </p>
        <span className="ml-auto rounded-full bg-amber-400 px-3 py-1 text-xs font-black text-amber-950">🔥 12 {t(lang, "streak")}</span>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-5">
        <div className="relative h-24 w-24 shrink-0">
          <svg viewBox="0 0 84 84" className="h-24 w-24 -rotate-90">
            <circle cx="42" cy="42" r="34" fill="none" stroke="rgba(163,230,53,0.15)" strokeWidth="9" />
            <circle cx="42" cy="42" r="34" fill="none" stroke="#a3e635" strokeWidth="9" strokeLinecap="round" strokeDasharray={ring} strokeDashoffset={ring * 0.28} />
          </svg>
          <div className="absolute inset-0 grid place-items-center text-center">
            <div>
              <p className="font-display text-xl font-black text-white">72%</p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-lime-200/80">{t(lang, "todayTotal")}</p>
            </div>
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-black uppercase text-white">🎓 IELTS Band 8.0</p>
          <div className="mt-2 grid gap-1.5 text-sm">
            {[["Grammar", true], ["Listening", true], ["Writing", false]].map(([name, done]) => (
              <p key={name} className="flex items-center gap-2 font-semibold text-lime-50/90">
                <span className={`grid h-5 w-5 place-items-center rounded-md text-[11px] font-black ${done ? "bg-lime-400 text-[#16260a]" : "border border-lime-300/40 text-transparent"}`}>✓</span>
                <span className={done ? "line-through opacity-60" : ""}>{name}</span>
              </p>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-6 rounded-3xl border border-lime-300/15 bg-black/25 p-4">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-lime-200">{t(lang, "report")}</p>
          <p className="font-display text-lg font-black text-lime-300">18.5 {t(lang, "hours")}</p>
        </div>
        <div className="mt-3 flex h-24 items-end gap-2">
          {bars.map((h, i) => (
            <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
              <div
                className={`bar-grow w-full rounded-t-lg ${i === 5 ? "bg-gradient-to-t from-amber-500 to-amber-300" : "bg-gradient-to-t from-lime-700 to-lime-400"}`}
                style={{ height: `${h}%`, animationDelay: `${i * 0.08}s` }}
              />
              <span className="text-[10px] font-bold text-lime-50/60">{days[i]}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const { lang } = useLang();
  const [user, setUser] = useState(null);
  useEffect(() => { fetch("/api/auth/me").then((r) => r.json()).then((d) => setUser(d.user)).catch(() => {}); }, []);

  const marquee = ["IELTS BAND 8.0", "UNIVERSITY EXAM", "NEW SKILL", "LANGUAGE", "FITNESS", "JOB PREPARATION", "CUSTOM GOAL"];
  const steps = lang === "bn"
    ? [["০১", "Goal Fixed করুন", "Template বেছে লক্ষ্য আর শেষ তারিখ ঠিক করুন।"], ["০২", "Day by Day টিক দিন", "প্রতিদিনের কাজ শেষ করে টিক দিন, মিনিট লিখুন।"], ["০৩", "Report দেখুন", "সপ্তাহে কত ঘণ্টা, আগের সপ্তাহের সঙ্গে তুলনা।"], ["০৪", "Summit জয় করুন", "Milestone আর Badge জিতে লক্ষ্যে পৌঁছান।"]]
    : [["01", "Fix the goal", "Pick a template, set the target and end date."], ["02", "Tick every day", "Finish today's blocks, tick them, log minutes."], ["03", "Read the report", "Weekly hours, compared with last week."], ["04", "Take the summit", "Win milestones and badges on the way up."]];

  return (
    <div className="summit-bg relative min-h-screen overflow-hidden">
      <div className="contours pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="grid-lines pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative">
        <TopBar user={user} />
        <main className="mx-auto w-full max-w-7xl px-4 sm:px-6">
          <section className="grid items-center gap-10 pb-14 pt-12 lg:grid-cols-[1.15fr_1fr] lg:pt-20">
            <div className="min-w-0">
              <span className="kicker">
                <span className="pulse-dot h-2 w-2 rounded-full bg-lime-400" />
                IELTS · University · Skill · Fitness · Job
              </span>
              <h1 className="headline mt-6 text-5xl text-white sm:text-7xl xl:text-8xl">
                {lang === "bn" ? (
                  <>লক্ষ্য <span className="lime">Fixed</span> করুন,<br /><span className="outline-text">প্রতিদিন</span><br />চূড়ার দিকে <span className="amber">উঠুন</span></>
                ) : (
                  <>Fix it.<br /><span className="lime">Tick it.</span><br /><span className="outline-text">Climb</span> <span className="amber">daily.</span></>
                )}
              </h1>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-lime-50/85 sm:text-lg">
                {lang === "bn"
                  ? "একটা নির্দিষ্ট Goal Fixed করুন, তারপর Day by Day টিক দিন। সপ্তাহে কত ঘণ্টা কাজ করলেন, কোন Goal-এ কতটা এগোলেন — Report-এ সব চোখের সামনে।"
                  : "Fix one goal, tick it off day by day, and see exactly how many hours you worked each week and how far each goal has climbed."}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href={user ? "/dashboard" : "/signup"} className="lime-btn rounded-full px-7 py-3.5 font-display text-base font-black uppercase tracking-wide">
                  {user ? t(lang, "goals") : t(lang, "signup")} →
                </Link>
                {!user && (
                  <Link href="/login" className="ghost-btn rounded-full px-7 py-3.5 font-display text-base font-black uppercase tracking-wide">
                    {t(lang, "login")}
                  </Link>
                )}
              </div>
              <div className="mt-9 flex flex-wrap gap-x-8 gap-y-3">
                {[[lang === "bn" ? "সপ্তাহে" : "Per week", "24h"], [lang === "bn" ? "প্রতিদিন" : "Every day", "4h"], [lang === "bn" ? "ভাষা" : "Languages", "BN / EN"]].map(([label, value]) => (
                  <div key={label}>
                    <p className="font-display text-2xl font-black text-lime-300">{value}</p>
                    <p className="text-xs font-bold uppercase tracking-widest text-lime-50/60">{label}</p>
                  </div>
                ))}
              </div>
            </div>
            <PreviewPanel lang={lang} />
          </section>
        </main>

        <div className="relative -rotate-1 border-y border-lime-300/30 bg-lime-400 py-2.5 shadow-glow">
          <div className="marquee-track">
            {[0, 1].map((copy) => (
              <div key={copy} className="flex shrink-0 items-center" aria-hidden={copy === 1}>
                {marquee.map((word) => (
                  <span key={`${copy}-${word}`} className="font-display flex items-center gap-6 pr-6 text-sm font-black uppercase tracking-[0.2em] text-[#16260a]">
                    {word} <span aria-hidden="true">✦</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        <main className="mx-auto w-full max-w-7xl px-4 sm:px-6">
          <section className="py-16">
            <p className="kicker">{lang === "bn" ? "Route Map" : "The route"}</p>
            <h2 className="headline mt-4 text-4xl text-white sm:text-5xl">
              {lang === "bn" ? <>Basecamp থেকে <span className="lime">Summit</span></> : <>Basecamp to <span className="lime">summit</span></>}
            </h2>
            <div className="relative mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <svg className="pointer-events-none absolute -top-6 left-0 hidden h-16 w-full lg:block" viewBox="0 0 1200 70" fill="none" preserveAspectRatio="none" aria-hidden="true">
                <path className="route-line" d="M10 60 C260 5 430 65 620 30 C810 -5 980 55 1190 15" stroke="#a3e635" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
              </svg>
              {steps.map(([num, title, sub]) => (
                <div key={num} className="panel panel-hover relative rounded-[1.8rem] p-6">
                  <p className="font-display text-4xl font-black text-lime-400/90">{num}</p>
                  <h3 className="font-display mt-3 text-lg font-black uppercase text-white">{title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-lime-50/75">{sub}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="pb-16">
            <p className="kicker">{t(lang, "features")}</p>
            <h2 className="headline mt-4 text-4xl text-white sm:text-5xl">
              {lang === "bn" ? <>কোন <span className="amber">পাহাড়</span> জয় করবেন?</> : <>Which <span className="amber">peak</span> is yours?</>}
            </h2>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {TEMPLATES.map((tpl) => (
                <Link key={tpl.key} href={user ? "/dashboard" : "/signup"} className="panel panel-hover group relative overflow-hidden rounded-[1.8rem] p-6">
                  <span className="absolute -right-6 -top-8 select-none text-[7rem] opacity-[0.07] transition group-hover:opacity-[0.14]" aria-hidden="true">{tpl.icon}</span>
                  <span className="grid h-14 w-14 place-items-center rounded-2xl border border-lime-300/30 bg-lime-400/10 text-3xl">{tpl.icon}</span>
                  <h3 className="font-display mt-4 text-xl font-black uppercase text-white">{lang === "bn" ? tpl.titleBn : tpl.titleEn}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-lime-50/75">{lang === "bn" ? tpl.descBn : tpl.descEn}</p>
                  <p className="mt-4 text-sm font-black uppercase tracking-wider text-lime-300">
                    {lang === "bn" ? "শুরু করুন" : "Start climbing"} <span className="inline-block transition group-hover:translate-x-1">→</span>
                  </p>
                </Link>
              ))}
            </div>
            <div className="glass-panel mt-12 flex flex-wrap items-center gap-5 rounded-[2rem] p-7 sm:p-9">
              <div className="min-w-0 flex-1">
                <h3 className="headline text-3xl text-white sm:text-4xl">
                  {lang === "bn" ? <>আজই প্রথম <span className="lime">ধাপটা</span> নিন</> : <>Take the first <span className="lime">step</span> today</>}
                </h3>
                <p className="mt-2 text-lime-50/80">{t(lang, "guestNote")}</p>
              </div>
              <Link href={user ? "/dashboard" : "/signup"} className="lime-btn rounded-full px-8 py-4 font-display text-base font-black uppercase tracking-wide">
                {user ? t(lang, "goals") : t(lang, "signup")} →
              </Link>
            </div>
          </section>
        </main>
        <footer className="border-t border-lime-300/15 py-7 text-center text-sm font-semibold text-lime-50/60">
          🏔️ Goal Tracker · Night Summit · {t(lang, "tagline")}
        </footer>
      </div>
    </div>
  );
}
