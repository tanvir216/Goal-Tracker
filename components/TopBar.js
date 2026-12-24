"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLang } from "./Providers";
import { t } from "@/lib/i18n";

export function SummitMark({ size = 40 }) {
  return (
    <span
      className="grid shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-lime-300 to-lime-600 shadow-glow"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M3 20 L9.5 8 L13 13.5 L15.5 10 L21 20 Z" fill="#16260a" />
        <circle cx="17.5" cy="5" r="2" fill="#f59e0b" />
      </svg>
    </span>
  );
}

export default function TopBar({ user }) {
  const { lang, setLang } = useLang();
  const router = useRouter();
  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }
  return (
    <header className="sticky top-0 z-40 border-b border-lime-300/15 bg-[#050b14]/85 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center gap-2 px-4 py-3 sm:gap-3 sm:px-6">
        <Link href={user ? "/dashboard" : "/"} className="flex items-center gap-2.5">
          <SummitMark />
          <span className="leading-none">
            <span className="font-display block text-lg font-black uppercase tracking-wide text-white">
              Goal<span className="text-lime-400"> Tracker</span>
            </span>
            <span className="mt-0.5 block text-[10px] font-bold uppercase tracking-[0.28em] text-lime-200/70">
              Night Summit
            </span>
          </span>
        </Link>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <div className="flex overflow-hidden rounded-full border border-lime-300/30 bg-white/5 p-0.5 text-sm font-bold">
            <button
              onClick={() => setLang("bn")}
              className={`rounded-full px-3.5 py-1.5 transition ${lang === "bn" ? "bg-lime-400 text-[#16260a]" : "text-lime-100/80 hover:text-white"}`}
            >
              বাংলা
            </button>
            <button
              onClick={() => setLang("en")}
              className={`rounded-full px-3.5 py-1.5 transition ${lang === "en" ? "bg-lime-400 text-[#16260a]" : "text-lime-100/80 hover:text-white"}`}
            >
              English
            </button>
          </div>
          {user ? (
            <>
              <span className="hidden items-center gap-2 rounded-full border border-lime-300/25 bg-lime-400/10 px-3.5 py-1.5 text-sm font-bold text-lime-100 sm:inline-flex">
                <span className="pulse-dot h-2 w-2 rounded-full bg-lime-400" />
                {user.name}
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${user.role === "admin" ? "bg-amber-400 text-amber-950" : "bg-lime-400/25 text-lime-200"}`}>
                  {user.role}
                </span>
              </span>
              <Link href="/settings" className="ghost-btn rounded-full px-4 py-2 text-sm font-bold">
                ⚙️ {lang === "bn" ? "Settings" : "Settings"}
              </Link>
              {user.role === "admin" && (
                <Link href="/admin" className="ghost-btn rounded-full px-4 py-2 text-sm font-bold">
                  {t(lang, "admin")}
                </Link>
              )}
              <button onClick={logout} className="rounded-full border border-red-400/40 bg-red-500/10 px-4 py-2 text-sm font-bold text-red-200 transition hover:bg-red-500/20">
                {t(lang, "logout")}
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="ghost-btn rounded-full px-4 py-2 text-sm font-bold">
                {t(lang, "login")}
              </Link>
              <Link href="/signup" className="lime-btn rounded-full px-4 py-2 text-sm font-black">
                {t(lang, "signup")}
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
