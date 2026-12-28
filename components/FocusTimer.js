"use client";
import { t } from "@/lib/i18n";
import { bnDigits } from "@/lib/stats";

// Full-screen dark focus timer, split out of the dashboard page (gt25).
export default function FocusTimer({ lang, taskTitle, timerSeconds, timerPlanned, timerRunning, timerDoneMsg, onToggle, onEnd, onClose }) {
  const toggleTimer = onToggle;
  const endTimer = onEnd;
  return (
      <div role="dialog" aria-modal="true" aria-label={t(lang, "focus")} className="fixed inset-0 z-[60] grid place-items-center p-6 text-center text-white"
        style={{ background: "radial-gradient(120% 90% at 50% 0%, #174B3B 0%, #101A17 70%)" }}>
        <div className="w-full max-w-lg">
          <p className="text-sm font-semibold tracking-wide text-cream-100/70">⏱️ {t(lang, "focus")}</p>
          <p className="mt-2 truncate text-lg font-semibold text-cream-100">
            {taskTitle}
          </p>
          <p className="display mt-4 text-[5.5rem] leading-none tabular-nums text-white sm:text-[8rem]">
            {bnDigits(String(Math.floor(timerSeconds / 60)).padStart(2, "0"), lang)}:{bnDigits(String(timerSeconds % 60).padStart(2, "0"), lang)}
          </p>
          <div className="mx-auto mt-6 h-1.5 max-w-sm overflow-hidden rounded-full bg-white/15">
            <div className="h-full rounded-full bg-[#DDF491] transition-all duration-500" style={{ width: `${timerPlanned ? Math.min(100, ((timerPlanned * 60 - timerSeconds) / (timerPlanned * 60)) * 100) : 0}%` }} />
          </div>
          {timerDoneMsg && !timerRunning && timerSeconds === 0 ? (
            <p className="mt-6 inline-block rounded-full bg-[#DDF491] px-5 py-2 font-bold text-ink-900">🎉 {timerDoneMsg}</p>
          ) : (
            <p className="mt-6 text-sm font-semibold text-cream-100/60">{lang === "bn" ? "শুধু এই কাজটাই। বাকি সব পরে।" : "Just this one task. Everything else can wait."}</p>
          )}
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button onClick={toggleTimer} className="rounded-full bg-[#DDF491] px-8 py-3.5 font-display text-sm font-bold text-ink-900 transition hover:brightness-110">
              {timerRunning ? t(lang, "pause") : t(lang, "resume")}
            </button>
            <button onClick={endTimer} className="rounded-full border border-white/30 px-8 py-3.5 font-display text-sm font-bold text-white transition hover:border-white">
              {lang === "bn" ? "শেষ করুন" : "End"}
            </button>
            <button onClick={onClose} className="rounded-full px-6 py-3.5 font-display text-sm font-bold text-cream-100/75 transition hover:text-white">
              {lang === "bn" ? "বন্ধ করুন (Esc)" : "Close (Esc)"}
            </button>
          </div>
        </div>
      </div>
  );
}
