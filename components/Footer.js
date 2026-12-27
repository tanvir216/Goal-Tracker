"use client";
import Link from "next/link";
import { useLang } from "./Providers";
import { t } from "@/lib/i18n";
import { TEMPLATES } from "@/lib/templates";
import InstallButton from "./InstallButton";
import { SummitMark } from "./TopBar";

export default function Footer() {
  const { lang } = useLang();
  return (
    <footer className="pitch-art mt-0 text-white">
      <div className="pitch-halfway hidden lg:block" />
      <div className="relative mx-auto w-full max-w-7xl px-4 pb-10 pt-16 sm:px-6">
        <h2 className="headline max-w-3xl text-5xl text-white sm:text-7xl">
          {lang === "bn" ? (
            <>প্রতিদিন এক ধাপ,<br /><span className="volt">চূড়া আপনারই।</span></>
          ) : (
            <>Climb under<br /><span className="volt">the lights.</span></>
          )}
        </h2>
        <div className="mt-12 grid gap-10 border-t border-white/15 pt-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Link href="/" aria-label="Goal Tracker home" className="group inline-flex items-center gap-3 rounded-2xl outline-none transition focus-visible:ring-2 focus-visible:ring-volt-400">
              <SummitMark size={40} />
              <span className="display text-lg text-white transition group-hover:text-volt-300">Goal <span className="text-volt-400">Tracker</span></span>
            </Link>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-cream-100/70">
              {lang === "bn"
                ? "একটা নির্দিষ্ট Goal Fixed করুন, Day by Day টিক দিন, সপ্তাহে কত ঘণ্টা কাজ করলেন Report-এ দেখুন — তারপর শুধু এগিয়ে যান।"
                : "Fix one goal, tick it off day by day, read your weekly hours report — then just keep climbing."}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {TEMPLATES.map((tpl) => (
                <span key={tpl.key} className="rounded-full border border-white/25 px-3 py-1 text-xs font-bold text-cream-100/80 transition hover:border-volt-400 hover:text-volt-300">
                  {tpl.icon} {lang === "bn" ? tpl.titleBn : tpl.titleEn}
                </span>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.3em] text-volt-400">{lang === "bn" ? "দ্রুত Link" : "Quick links"}</p>
            <div className="mt-4 grid gap-2.5 text-sm font-semibold text-cream-100/85">
              <Link href="/" className="w-fit transition hover:translate-x-1 hover:text-volt-300">{lang === "bn" ? "Home" : "Home"}</Link>
              <Link href="/dashboard" className="w-fit transition hover:translate-x-1 hover:text-volt-300">Dashboard</Link>
              <Link href="/login" className="w-fit transition hover:translate-x-1 hover:text-volt-300">{t(lang, "login")}</Link>
              <Link href="/signup" className="w-fit transition hover:translate-x-1 hover:text-volt-300">{t(lang, "signup")}</Link>
              <Link href="/settings" className="w-fit transition hover:translate-x-1 hover:text-volt-300">Settings</Link>
              <Link href="/report" className="w-fit transition hover:translate-x-1 hover:text-volt-300">{lang === "bn" ? "মাসিক Report" : "Monthly report"}</Link>
            </div>
          </div>
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.3em] text-ember-400">{lang === "bn" ? "আজই শুরু করুন" : "Start today"}</p>
            <p className="mt-4 text-sm leading-relaxed text-cream-100/70">
              {lang === "bn"
                ? "IELTS, University পরীক্ষা, নতুন Skill, Fitness — যেকোনো Goal-এর জন্য একটাই Board।"
                : "IELTS, university exams, a new skill, fitness — one board for every goal."}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link href="/signup" className="grad-btn inline-flex rounded-full px-6 py-3 text-sm font-extrabold uppercase tracking-wide">
                {t(lang, "signup")} →
              </Link>
              <InstallButton variant="footer" />
            </div>
          </div>
        </div>
        <div className="mt-10 flex flex-wrap gap-2 border-t border-white/10 pt-6 text-xs font-semibold text-cream-100/50">
          <span>🏔️ Goal Tracker — {t(lang, "tagline")}</span>
          <span className="ml-auto">{lang === "bn" ? "Browser + Server-এ Data Save থাকে" : "Data saved in browser + server"}</span>
        </div>
      </div>
    </footer>
  );
}
