"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLang } from "./Providers";
import { t } from "@/lib/i18n";
import InstallButton from "./InstallButton";
import Avatar from "./Avatar";
import Logo from "./Logo";

export function clearBrowserData() {
  try {
    const prefixes = ["goal-tracker-cache-", "goal-tracker-queue-", "goal-note-", "goal-tracker-draft"];
    Object.keys(localStorage)
      .filter((key) => prefixes.some((prefix) => key.startsWith(prefix)))
      .forEach((key) => localStorage.removeItem(key));
  } catch {}
}

function MenuIcon({ d }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      {d.map((path) => (
        <path key={path} d={path} />
      ))}
    </svg>
  );
}

const ICONS = {
  dashboard: ["M4 4h7v7H4z", "M13 4h7v4h-7z", "M13 10h7v10h-7z", "M4 13h7v7H4z"],
  settings: ["M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", "M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.9 2.9l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.2a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.9-2.9l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.2a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.9-2.9l.1.1a1.7 1.7 0 0 0 1.9.3h0a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.2a1.7 1.7 0 0 0 1 1.5h0a1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.9 2.9l-.1.1a1.7 1.7 0 0 0-.3 1.9v0a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.2a1.7 1.7 0 0 0-1.4 1z"],
  admin: ["M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6z", "M9.5 12l2 2 3.5-4"],
  logout: ["M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4", "M16 17l5-5-5-5", "M21 12H9"],
};

export default function TopBar({ user: userProp }) {
  const { lang, setLang, theme, setTheme } = useLang();
  const router = useRouter();
  const pathname = usePathname();
  const bn = lang === "bn";
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState(userProp || null);

  useEffect(() => { setUser(userProp || null); }, [userProp]);

  // Settings dispatches this after saving a profile photo/name so the
  // navbar updates immediately without a reload.
  useEffect(() => {
    function onUserUpdated(event) {
      if (event.detail) setUser((prev) => ({ ...(prev || {}), ...event.detail }));
    }
    window.addEventListener("goal-tracker-user-updated", onUserUpdated);
    return () => window.removeEventListener("goal-tracker-user-updated", onUserUpdated);
  }, []);
  const menuRef = useRef(null);
  const buttonRef = useRef(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    function onPointerDown(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) setMenuOpen(false);
    }
    function onKey(event) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  async function logout() {
    setMenuOpen(false);
    // Unsaved offline work lives in the browser queue and would be lost on logout.
    let pending = 0;
    try {
      for (const key of Object.keys(localStorage)) {
        if (!key.startsWith("goal-tracker-queue-")) continue;
        const queue = JSON.parse(localStorage.getItem(key) || "[]");
        if (Array.isArray(queue)) pending += queue.length;
      }
    } catch {}
    if (pending > 0) {
      const msg = lang === "bn"
        ? "কিছু কাজ এখনো server-এ save হয়নি (offline-এ জমে আছে)। Logout করলে সেগুলো হারিয়ে যাবে। তবু logout করবেন?"
        : "Some work has not saved to the server yet (waiting offline). Logging out will lose it. Log out anyway?";
      if (!window.confirm(msg)) return;
    }
    clearBrowserData();
    try { await fetch("/api/auth/logout", { method: "POST" }); } catch {}
    router.push("/login");
    router.refresh();
  }

  const isAdmin = user?.role === "admin";
  const menuItems = user
    ? [
        { href: "/dashboard", label: t(lang, "dashboard"), icon: ICONS.dashboard },
        { href: "/settings", label: t(lang, "settings"), icon: ICONS.settings },
        ...(isAdmin ? [{ href: "/admin", label: t(lang, "admin"), icon: ICONS.admin }] : []),
      ]
    : [];

  return (
    <header className="pointer-events-none sticky top-0 z-40 px-2 pt-2 sm:px-6 sm:pt-3">
      <div className="pointer-events-auto mx-auto flex w-fit max-w-full flex-nowrap items-center gap-1 rounded-full border border-white/15 bg-ink-950/95 py-1.5 pl-1.5 pr-1.5 sm:gap-1.5 sm:py-2 sm:pl-2.5 sm:pr-2 shadow-[0_22px_48px_-20px_rgba(5,15,10,0.80)] backdrop-blur sm:gap-2.5 sm:pl-3.5 sm:pr-2.5">
        <Link href="/" aria-label="Goal Tracker home" className="group flex shrink-0 items-center gap-3 rounded-2xl outline-none transition focus-visible:ring-2 focus-visible:ring-volt-400">
          <Logo size={38} className="shadow-glow transition duration-300 group-hover:scale-105" />
          <span className="hidden leading-none md:block">
            <span className="display block text-base text-white transition group-hover:text-volt-300 sm:text-lg">
              Goal <span className="text-volt-400">Tracker</span>
            </span>
            <span className="mt-1 hidden text-[10px] font-bold uppercase tracking-[0.14em] text-cream-100/50 lg:block">
              {bn ? "প্রতিদিন এক ধাপ" : "Every day · One step"}
            </span>
          </span>
        </Link>
        <div className="ml-1 flex flex-nowrap items-center gap-1.5 sm:ml-3 sm:gap-2">
          <InstallButton />
          <button
            type="button"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            aria-label={theme === "dark" ? (bn ? "Light mode চালু করুন" : "Switch to light mode") : (bn ? "Dark mode চালু করুন" : "Switch to dark mode")}
            title={theme === "dark" ? "Light mode" : "Dark mode"}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/25 sm:h-10 sm:w-10 text-base text-white transition hover:border-volt-400 hover:text-volt-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-volt-400"
          >
            <span aria-hidden="true">{theme === "dark" ? "☀" : "🌙"}</span>
          </button>
          <div className="flex shrink-0 overflow-hidden rounded-full border border-white/20 p-0.5 text-sm font-bold">
            <button onClick={() => setLang("bn")} aria-pressed={lang === "bn"} className={`rounded-full px-1.5 py-1 text-[13px] transition min-[420px]:px-2.5 sm:px-3.5 sm:py-1.5 sm:text-sm ${lang === "bn" ? "bg-volt-400 text-ink-900" : "text-cream-100/80 hover:text-white"}`}>
              বাংলা
            </button>
            <button onClick={() => setLang("en")} aria-pressed={lang === "en"} className={`rounded-full px-1.5 py-1 text-[13px] transition min-[420px]:px-2.5 sm:px-3.5 sm:py-1.5 sm:text-sm ${lang === "en" ? "bg-volt-400 text-ink-900" : "text-cream-100/80 hover:text-white"}`}>
              English
            </button>
          </div>
          {user ? (
            <div ref={menuRef} className="relative shrink-0">
              <button
                ref={buttonRef}
                type="button"
                onClick={() => setMenuOpen((value) => !value)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                aria-label={bn ? `${user.name} — মেনু খুলুন` : `${user.name} — open menu`}
                className={`flex items-center gap-2 rounded-full border py-1 pl-1 pr-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-volt-400 sm:pr-3 ${menuOpen ? "border-volt-400 bg-volt-400/15" : "border-white/25 hover:border-volt-400/70 hover:bg-white/5"}`}
              >
                <span className="relative shrink-0">
                  <Avatar user={user} size={32} textClass="text-sm" />
                  <span className="pulse-dot absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-ink-950 bg-volt-400" aria-hidden="true" />
                </span>
                <span className="hidden max-w-36 truncate text-sm font-bold text-white md:block">{user.name}</span>
                <span className={`hidden rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide lg:block ${isAdmin ? "bg-ember-500 text-white" : "border border-white/30 text-cream-100/80"}`}>
                  {user.role}
                </span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`shrink-0 text-cream-100/80 transition duration-200 ${menuOpen ? "rotate-180" : ""}`}>
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </button>
              {menuOpen && (
                <div
                  role="menu"
                  aria-label={bn ? "আপনার মেনু" : "Your menu"}
                  style={{ animationDuration: "0.18s" }} className="animate-fade-up absolute right-0 top-full z-50 mt-3 w-72 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-3xl border border-ink-900/10 bg-cream-50 shadow-[0_28px_60px_-24px_rgba(59,36,21,0.70)]"
                >
                  <div className="flex items-center gap-3 border-b border-ink-900/10 bg-ink-900/5 px-5 py-4">
                    <Avatar user={user} size={44} textClass="text-lg" />
                    <span className="min-w-0">
                      <span className="flex items-center gap-2">
                        <span className="truncate font-display text-base font-bold text-ink-900">{user.name}</span>
                        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${isAdmin ? "bg-ember-500 text-white" : "bg-ink-900/10 text-ink-900/70"}`}>
                          {user.role}
                        </span>
                      </span>
                      {user.email && <span className="mt-0.5 block truncate text-xs font-semibold text-ink-900/60">{user.email}</span>}
                    </span>
                  </div>
                  <nav className="grid gap-1 p-2">
                    {menuItems.map((item) => {
                      const active = pathname === item.href || pathname?.startsWith(`${item.href}/`);
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          role="menuitem"
                          aria-current={active ? "page" : undefined}
                          onClick={() => setMenuOpen(false)}
                          className={`flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-volt-500 ${active ? "bg-volt-400 text-ink-900" : "text-ink-900/80 hover:bg-ink-900/5 hover:text-ink-900"}`}
                        >
                          <MenuIcon d={item.icon} />
                          <span className="truncate">{item.label}</span>
                          {active && <span className="ml-auto h-2 w-2 shrink-0 rounded-full bg-ink-900" aria-hidden="true" />}
                        </Link>
                      );
                    })}
                  </nav>
                  <div className="border-t border-ink-900/10 p-2">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={logout}
                      className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-bold text-ember-500 transition hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ember-400"
                    >
                      <MenuIcon d={ICONS.logout} />
                      {t(lang, "logout")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link href="/login" className="shrink-0 rounded-full border border-white/25 px-3.5 py-2 text-sm font-bold text-white transition hover:border-volt-400 hover:text-volt-300 sm:px-4">
                {t(lang, "login")}
              </Link>
              <Link href="/signup" className="grad-btn hidden shrink-0 rounded-full px-4 py-2 text-sm font-bold tracking-wide min-[420px]:block">
                {t(lang, "signup")}
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
