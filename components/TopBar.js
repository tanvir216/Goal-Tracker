"use client";
import { useEffect, useState } from "react";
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

function NavIcon({ d }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      {d.map((path) => (
        <path key={path} d={path} />
      ))}
    </svg>
  );
}

const ICONS = {
  overview: ["M3 10.5 12 3l9 7.5", "M5 9.5V21h14V9.5", "M9.5 21v-6h5v6"],
  goals: ["M12 12h.01", "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", "M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z"],
  calendar: ["M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z", "M4 10h16", "M8 3v4", "M16 3v4"],
  analytics: ["M4 20V10", "M10 20V4", "M16 20v-8", "M22 20H2"],
  more: ["M5 12h.01", "M12 12h.01", "M19 12h.01"],
  settings: ["M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", "M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.9 2.9l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.2a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.9-2.9l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.2a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.9-2.9l.1.1a1.7 1.7 0 0 0 1.9.3h0a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.2a1.7 1.7 0 0 0 1 1.5h0a1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.9 2.9l-.1.1a1.7 1.7 0 0 0-.3 1.9v0a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.2a1.7 1.7 0 0 0-1.4 1z"],
  admin: ["M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6z", "M9.5 12l2 2 3.5-4"],
  logout: ["M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4", "M16 17l5-5-5-5", "M21 12H9"],
  rocket: ["M5 15c-1.5 1.2-2 5-2 5s3.8-.5 5-2", "M9 15l-3-3c1-4 4-8 9-9 3.5-.7 6 1.5 5.3 5C19.3 13 15.5 16 12 17l-3-2z", "M14 8h.01"],
};

export default function TopBar({ user: userProp }) {
  const { lang, setLang, theme, setTheme } = useLang();
  const router = useRouter();
  const pathname = usePathname();
  const bn = lang === "bn";
  const [user, setUser] = useState(userProp || null);
  const [tab, setTab] = useState("today");

  useEffect(() => { setUser(userProp || null); }, [userProp]);

  useEffect(() => {
    function onUserUpdated(event) {
      if (event.detail) setUser((prev) => ({ ...(prev || {}), ...event.detail }));
    }
    function onTab(event) {
      if (event.detail) setTab(String(event.detail));
    }
    window.addEventListener("goal-tracker-user-updated", onUserUpdated);
    window.addEventListener("goal-tracker-tab", onTab);
    return () => {
      window.removeEventListener("goal-tracker-user-updated", onUserUpdated);
      window.removeEventListener("goal-tracker-tab", onTab);
    };
  }, []);

  async function logout() {
    let pending = 0;
    try {
      for (const key of Object.keys(localStorage)) {
        if (!key.startsWith("goal-tracker-queue-")) continue;
        const queue = JSON.parse(localStorage.getItem(key) || "[]");
        if (Array.isArray(queue)) pending += queue.length;
      }
    } catch {}
    if (pending > 0) {
      const msg = bn
        ? "কিছু কাজ এখনো server-এ save হয়নি (offline-এ জমে আছে)। Logout করলে সেগুলো হারিয়ে যাবে। তবু logout করবেন?"
        : "Some work has not saved to the server yet (waiting offline). Logging out will lose it. Log out anyway?";
      if (!window.confirm(msg)) return;
    }
    clearBrowserData();
    try { await fetch("/api/auth/logout", { method: "POST" }); } catch {}
    router.push("/login");
    router.refresh();
  }

  function goTab(key) {
    setTab(key);
    try { sessionStorage.setItem("goal-tracker-tab", key); } catch {}
    window.dispatchEvent(new CustomEvent("goal-tracker-tab", { detail: key }));
    if (pathname !== "/dashboard") router.push("/dashboard");
  }

  const isAdmin = user?.role === "admin";
  const onDashboard = pathname === "/dashboard";
  const navItems = [
    { key: "today", label: bn ? "আজ" : "Overview", icon: ICONS.overview, active: onDashboard && tab === "today", onClick: () => goTab("today") },
    { key: "goals", label: bn ? "আমার Goal" : "My Goals", icon: ICONS.goals, active: onDashboard && tab === "goals", onClick: () => goTab("goals") },
    { key: "report", label: bn ? "ক্যালেন্ডার" : "Calendar", icon: ICONS.calendar, active: onDashboard && tab === "report", onClick: () => goTab("report") },
    { key: "analytics", label: bn ? "রিপোর্ট" : "Analytics", icon: ICONS.analytics, href: "/report", active: pathname === "/report" },
    { key: "more", label: bn ? "আরও" : "More", icon: ICONS.more, active: onDashboard && tab === "more", onClick: () => goTab("more") },
    { key: "settings", label: t(lang, "settings"), icon: ICONS.settings, href: "/settings", active: pathname === "/settings" },
    ...(isAdmin ? [{ key: "admin", label: t(lang, "admin"), icon: ICONS.admin, href: "/admin", active: pathname === "/admin" }] : []),
  ];

  const itemClass = (active) =>
    `flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-[15px] font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F26B1D] ${
      active
        ? "bg-[#F26B1D] text-white shadow-[0_14px_30px_-14px_rgba(200,80,0,0.9)]"
        : "text-[#3A2415]/80 hover:bg-white/70 hover:text-[#241408]"
    }`;

  return (
    <>
      {user && (
        <aside className="gt-sidebar fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-[#3A2415]/10 bg-[#FBF1DE]/90 px-4 py-5 backdrop-blur lg:flex" aria-label={bn ? "মূল মেনু" : "Main menu"}>
          <Link href="/" aria-label="Goal Tracker home" className="flex items-center gap-2.5 rounded-2xl px-2 outline-none focus-visible:ring-2 focus-visible:ring-[#F26B1D]">
            <Logo size={38} />
            <span className="font-display text-xl font-extrabold tracking-tight text-[#241408]">Goal Tracker</span>
          </Link>

          <nav className="mt-8 grid gap-1.5">
            {navItems.map((item) =>
              item.href ? (
                <Link key={item.key} href={item.href} aria-current={item.active ? "page" : undefined} className={itemClass(item.active)}>
                  <NavIcon d={item.icon} /><span className="truncate">{item.label}</span>
                </Link>
              ) : (
                <button key={item.key} type="button" onClick={item.onClick} aria-current={item.active ? "page" : undefined} className={itemClass(item.active)}>
                  <NavIcon d={item.icon} /><span className="truncate">{item.label}</span>
                </button>
              )
            )}
          </nav>

          <div className="mt-8 rounded-3xl bg-[#FFE8D1] p-4">
            <span className="text-[#E85D04]"><NavIcon d={ICONS.rocket} /></span>
            <p className="mt-2 font-display text-[15px] font-bold leading-snug text-[#241408]">
              {bn ? "বড় স্বপ্ন দেখুন।" : "Dream bigger."}<br />{bn ? "আরও এগিয়ে যান।" : "Achieve more."}
            </p>
            <button type="button" onClick={() => goTab("goals")}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#241408] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#3A2415]">
              {bn ? "নতুন Goal যোগ করুন" : "Add New Goal"} <span aria-hidden="true">+</span>
            </button>
            <div className="mt-3 flex justify-center"><InstallButton /></div>
          </div>

          <div className="mt-auto border-t border-[#3A2415]/10 pt-4">
            <div className="flex items-center gap-3 px-2">
              <Avatar user={user} size={42} textClass="text-base" />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate font-display text-[15px] font-bold text-[#241408]">{user.name}</span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${isAdmin ? "bg-[#F26B1D] text-white" : "bg-[#3A2415]/10 text-[#3A2415]/70"}`}>{user.role}</span>
                </span>
                {user.email && <span className="block truncate text-xs font-semibold text-[#3A2415]/55">{user.email}</span>}
              </span>
            </div>
            <button type="button" onClick={logout}
              className="mt-3 flex w-full items-center gap-3 rounded-2xl px-4 py-2.5 text-left text-sm font-bold text-[#C44E02] transition hover:bg-white/70">
              <NavIcon d={ICONS.logout} />{t(lang, "logout")}
            </button>
          </div>
        </aside>
      )}

      <header className="sticky top-0 z-40 px-3 pt-3 sm:px-6 lg:pl-[17.5rem]">
        <div className="ordi-panel mx-auto flex w-full max-w-7xl flex-nowrap items-center gap-2 rounded-[1.6rem] px-3 py-2.5 shadow-[0_24px_50px_-30px_rgba(90,50,10,0.6)] sm:gap-3 sm:px-5">
          {!user && (
            <Link href="/" aria-label="Goal Tracker home" className="flex shrink-0 items-center gap-2.5 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-[#F26B1D]">
              <Logo size={36} />
              <span className="font-display hidden text-lg font-extrabold uppercase tracking-wide text-white drop-shadow-sm min-[420px]:block">Goal Tracker</span>
            </Link>
          )}
          {user && (
            <Link href="/" aria-label="Goal Tracker home" className="shrink-0 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-[#F26B1D] lg:hidden">
              <Logo size={36} />
            </Link>
          )}
          <form
            className="relative min-w-0 flex-1 sm:max-w-md"
            onSubmit={(ev) => {
              ev.preventDefault();
              const q = new FormData(ev.currentTarget).get("q") || "";
              window.dispatchEvent(new CustomEvent("goal-tracker-search", { detail: String(q) }));
              if (pathname !== "/dashboard") router.push("/dashboard");
            }}
          >
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#3A2415]/50" aria-hidden="true">🔍</span>
            <input name="q" type="search" aria-label={bn ? "Goal খুঁজুন" : "Search goals"}
              placeholder={bn ? "আপনার Goal খুঁজুন..." : "Search your goals..."}
              className="h-11 w-full rounded-full border border-white/50 bg-white/55 pl-10 pr-3 text-sm font-semibold text-[#241408] outline-none placeholder:text-[#3A2415]/45 focus:bg-white/85" />
          </form>
          <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
            {user && (
              <Link href="/settings" aria-label={bn ? "Reminder ও Settings" : "Reminders and settings"}
                className="relative grid h-11 w-11 place-items-center rounded-full bg-white text-base shadow-sm transition hover:bg-[#FFF3E2]">
                🔔<span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-[#F26B1D]" aria-hidden="true" />
              </Link>
            )}
            <button type="button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label={theme === "dark" ? "Light mode" : "Dark mode"}
              className="grid h-11 w-11 place-items-center rounded-full bg-white text-base shadow-sm transition hover:bg-[#FFF3E2]">
              <span aria-hidden="true">{theme === "dark" ? "☀" : "🌙"}</span>
            </button>
            <div className="hidden overflow-hidden rounded-full bg-white/60 p-0.5 text-sm font-bold min-[420px]:flex">
              <button onClick={() => setLang("bn")} aria-pressed={lang === "bn"} className={`rounded-full px-2.5 py-1.5 text-[13px] ${lang === "bn" ? "bg-[#F26B1D] text-white" : "text-[#3A2415]/70"}`}>বাংলা</button>
              <button onClick={() => setLang("en")} aria-pressed={lang === "en"} className={`rounded-full px-2.5 py-1.5 text-[13px] ${lang === "en" ? "bg-[#F26B1D] text-white" : "text-[#3A2415]/70"}`}>English</button>
            </div>
            {!user && (
              <>
                <Link href="/login" className="shrink-0 rounded-2xl bg-white px-4 py-3 text-sm font-bold text-[#241408] shadow-sm">{t(lang, "login")}</Link>
                <Link href="/signup" className="hidden shrink-0 rounded-2xl bg-[#F26B1D] px-4 py-3 text-sm font-bold text-white shadow-sm min-[420px]:block">{t(lang, "signup")}</Link>
              </>
            )}
          </div>
        </div>
      </header>

      {user && (
        <nav className="gt-bottombar fixed inset-x-3 bottom-3 z-40 grid grid-cols-5 gap-1 rounded-full border border-[#3A2415]/10 bg-[#FBF1DE]/95 p-1 shadow-[0_20px_45px_-20px_rgba(90,50,10,0.7)] backdrop-blur lg:hidden" aria-label={bn ? "মূল মেনু" : "Main menu"}>
          {[
            { key: "today", label: bn ? "আজ" : "Today", icon: ICONS.overview, active: onDashboard && tab === "today", onClick: () => goTab("today") },
            { key: "goals", label: bn ? "লক্ষ্য" : "Goals", icon: ICONS.goals, active: onDashboard && tab === "goals", onClick: () => goTab("goals") },
            { key: "report", label: bn ? "রিপোর্ট" : "Report", icon: ICONS.calendar, active: onDashboard && tab === "report", onClick: () => goTab("report") },
            { key: "settings", label: t(lang, "settings"), icon: ICONS.settings, href: "/settings", active: pathname === "/settings" },
          ].map((item) =>
            item.href ? (
              <Link key={item.key} href={item.href} aria-current={item.active ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 rounded-full px-1 py-2 text-[11px] font-bold ${item.active ? "bg-[#F26B1D] text-white" : "text-[#3A2415]/70"}`}>
                <NavIcon d={item.icon} />{item.label}
              </Link>
            ) : (
              <button key={item.key} type="button" onClick={item.onClick} aria-current={item.active ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 rounded-full px-1 py-2 text-[11px] font-bold ${item.active ? "bg-[#F26B1D] text-white" : "text-[#3A2415]/70"}`}>
                <NavIcon d={item.icon} />{item.label}
              </button>
            )
          )}
          <button type="button" onClick={logout} aria-label={t(lang, "logout")}
            className="flex flex-col items-center gap-0.5 rounded-full px-1 py-2 text-[11px] font-bold text-[#C44E02]">
            <Avatar user={user} size={22} textClass="text-[10px]" />{bn ? "বের হন" : "Log out"}
          </button>
        </nav>
      )}
    </>
  );
}
