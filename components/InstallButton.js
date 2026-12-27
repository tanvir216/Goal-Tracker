"use client";
import { useEffect, useRef, useState } from "react";
import { useLang } from "./Providers";
import { useInstall } from "./useInstall";
import { bnDigits } from "@/lib/stats";

export default function InstallButton({ variant = "nav" }) {
  const { lang } = useLang();
  const bn = lang === "bn";
  const { canInstall, installed, isIos, install } = useInstall();
  const [showHelp, setShowHelp] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!showHelp) return;
    function onClick(event) {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) setShowHelp(false);
    }
    function onKey(event) {
      if (event.key === "Escape") setShowHelp(false);
    }
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [showHelp]);

  if (installed) return null;

  async function onClick() {
    if (canInstall) {
      const result = await install();
      if (result === "unavailable") setShowHelp(true);
      return;
    }
    setShowHelp((value) => !value);
  }

  const steps = isIos
    ? (bn
      ? ["Safari-র নিচে Share বোতামে চাপ দিন", "“Add to Home Screen” বেছে নিন", "Add চাপলেই Icon থেকে App খুলবে"]
      : ["Tap the Share button in Safari", "Choose “Add to Home Screen”", "Tap Add and open it from the icon"])
    : (bn
      ? ["Browser-এর Menu (⋮) খুলুন", "“Install app” বা “Add to Home screen” বেছে নিন", "Install চাপলেই Icon থেকে App খুলবে"]
      : ["Open the browser menu (⋮)", "Choose “Install app” or “Add to Home screen”", "Tap Install and open it from the icon"]);

  return (
    <span ref={wrapRef} className="relative inline-flex">
      <button
        type="button"
        onClick={onClick}
        aria-expanded={showHelp}
        className={variant === "footer"
          ? "inline-flex items-center gap-2 rounded-full border border-volt-400/60 bg-volt-400/10 px-5 py-2.5 text-sm font-extrabold text-volt-300 transition hover:-translate-y-0.5 hover:bg-volt-400 hover:text-ink-900"
          : "inline-flex items-center gap-1.5 rounded-full border border-ember-400/70 bg-ember-500/15 px-2 py-1.5 text-sm min-[420px]:px-3 sm:px-3.5 sm:py-2 font-extrabold text-ember-400 transition hover:-translate-y-0.5 hover:bg-ember-500 hover:text-white"}
      >
        <span aria-hidden="true">📲</span>
        <span className={variant === "footer" ? "" : "hidden lg:inline"}>{bn ? "App Install" : "Install App"}</span>
      </button>
      {showHelp && (
        <span className={`animate-fade-up absolute z-50 w-72 max-w-[calc(100vw-2rem)] rounded-3xl border border-ink-900/10 bg-cream-50 p-5 text-left shadow-[0_28px_60px_-24px_rgba(7,19,13,0.70)] ${variant === "footer" ? "bottom-full left-0 mb-3" : "right-0 top-full mt-3"}`}>
          <span className="flex items-start justify-between gap-3">
            <span className="font-display text-base font-extrabold text-ink-900">
              📲 {bn ? "App Install করুন" : "Install the app"}
            </span>
            <button
              type="button"
              onClick={() => setShowHelp(false)}
              aria-label={bn ? "বন্ধ করুন" : "Close"}
              className="shrink-0 rounded-lg px-2 py-0.5 text-lg leading-none text-ink-900/60 transition hover:bg-ink-900/10 hover:text-ink-900"
            >
              ×
            </button>
          </span>
          <span className="mt-2 block text-sm leading-snug text-ink-900/65">
            {bn
              ? "Install করলে Icon থেকে সরাসরি খুলবে। Browser-এও আগের মতোই ব্যবহার করা যাবে।"
              : "Install it to open straight from an icon. You can keep using it in the browser too."}
          </span>
          <span className="mt-4 grid gap-2.5">
            {steps.map((step, index) => (
              <span key={step} className="flex items-start gap-2.5 text-sm font-semibold text-ink-900/85">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-volt-400 text-xs font-black text-ink-900">{bnDigits(index + 1, lang)}</span>
                <span>{step}</span>
              </span>
            ))}
          </span>
        </span>
      )}
    </span>
  );
}
