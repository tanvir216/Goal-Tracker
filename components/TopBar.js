"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLang } from "./Providers";
import { t } from "@/lib/i18n";
import InstallButton from "./InstallButton";

export function SummitMark({ size = 44 }) {
  return (
    <span className="relative flex shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-volt-400 shadow-glow transition duration-300 group-hover:-rotate-3 group-hover:scale-105" style={{ width: size, height: size }} aria-hidden="true">
      <span className="absolute h-7 w-7 rounded-full border-2 border-ink-900/70" />
      <span className="absolute h-full w-0.5 bg-ink-900/40" />
      <svg className="relative" width={size * 0.66} height={size * 0.66} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M3 20 L9.5 8 L13 13.5 L15.5 10 L21 20 Z" fill="#07130d" />
        <path d="M15.5 10 L15.5 4.5 L20 6.2 L15.5 8 Z" fill="#ff6b00" />
      </svg>
    </span>
  );
}

export function clearBrowserData() {
  try {
    const prefixes = ["goal-tracker-cache-", "goal-tracker-queue-", "goal-note-", "goal-tracker-draft"];
    Object.keys(localStorage)
      .filter((key) => prefixes.some((prefix) => key.startsWith(prefix)))
      .forEach((key) => localStorage.removeItem(key));
  } catch {}
}

export default function TopBar({ user }) {
  const { lang, setLang, theme, setTheme } = useLang();
  const router = useRouter();
  const bn = lang === "bn";
  async function logout() {
    clearBrowserData();
    try { await fetch("/api/auth/logout", { method: "POST" }); } catch {}
    router.push("/login");
    router.refresh();
  }
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-ink-950/95 shadow-[0_14px_36px_-24px_rgba(5,15,10,0.9)] backdrop-blur">
      <div className="mx-auto flex min-h-16 w-full max-w-7xl flex-wrap items-center gap-2 px-4 py-2 sm:gap-3 sm:px-6">
        <Link href="/" aria-label="Goal Tracker home" className="group flex items-center gap-3 rounded-2xl outline-none transition focus-visible:ring-2 focus-visible:ring-volt-400">
          <SummitMark />
          <span className="leading-none">
            <span className="display block text-lg text-white transition group-hover:text-volt-300">
              Goal <span className="text-volt-400">Tracker</span>
            </span>
            <span className="mt-1 block text-[10px] font-extrabold uppercase tracking-[0.28em] text-cream-100/50">
              {lang === "bn" ? "প্রতিদিন এক ধাপ" : "Every day · One step"}
            </span>
          </span>
        </Link>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <InstallButton />
          <button
            type="button"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            aria-label={theme === "dark" ? (bn ? "Light mode চালু করুন" : "Switch to light mode") : (bn ? "Dark mode চালু করুন" : "Switch to dark mode")}
            title={theme === "dark" ? (bn ? "Light mode" : "Light mode") : (bn ? "Dark mode" : "Dark mode")}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/25 text-base text-white transition hover:border-volt-400 hover:text-volt-300"
          >
            <span aria-hidden="true">{theme === "dark" ? "☀" : "🌙"}</span>
          </button>
          <div className="flex overflow-hidden rounded-full border border-white/20 p-0.5 text-sm font-bold">
            <button onClick={() => setLang("bn")} className={`rounded-full px-3.5 py-1.5 transition ${lang === "bn" ? "bg-volt-400 text-ink-900" : "text-cream-100/80 hover:text-white"}`}>
              বাংলা
            </button>
            <button onClick={() => setLang("en")} className={`rounded-full px-3.5 py-1.5 transition ${lang === "en" ? "bg-volt-400 text-ink-900" : "text-cream-100/80 hover:text-white"}`}>
              English
            </button>
          </div>
          {user ? (
            <>
              <span className="hidden max-w-56 items-center gap-2 truncate rounded-full border border-volt-400/40 bg-volt-400/10 px-3 py-1.5 text-xs font-bold text-volt-300 sm:inline-flex">
                <span className="pulse-dot h-2 w-2 shrink-0 rounded-full bg-volt-400" />
                <span className="truncate">{user.name} · {user.role}</span>
              </span>
              <Link href="/dashboard" className="rounded-full bg-volt-400 px-4 py-2 text-sm font-extrabold uppercase tracking-wide text-ink-900 shadow-glow transition hover:-translate-y-0.5 hover:bg-volt-300">
                {lang === "bn" ? "Dashboard" : "Dashboard"}
              </Link>
              <Link href="/settings" className="rounded-full border border-white/25 px-4 py-2 text-sm font-bold text-white transition hover:border-volt-400 hover:text-volt-300">
                ⚙️ Settings
              </Link>
              {user.role === "admin" && (
                <Link href="/admin" className="rounded-full border border-white/25 px-4 py-2 text-sm font-bold text-white transition hover:border-ember-400 hover:text-ember-400">
                  {t(lang, "admin")}
                </Link>
              )}
              <button onClick={logout} className="rounded-full border border-white/25 px-4 py-2 text-sm font-bold text-white transition hover:border-ember-400 hover:text-ember-400">
                {t(lang, "logout")}
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="rounded-full border border-white/25 px-4 py-2 text-sm font-bold text-white transition hover:border-volt-400 hover:text-volt-300">
                {t(lang, "login")}
              </Link>
              <Link href="/signup" className="grad-btn rounded-full px-4 py-2 text-sm font-extrabold uppercase tracking-wide">
                {t(lang, "signup")}
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
