"use client";
import Link from "next/link";
import { useLang } from "./Providers";
import { usePathname } from "next/navigation";
import { t } from "@/lib/i18n";
import Logo from "./Logo";

export default function Footer() {
  const { lang } = useLang();
  const pathname = usePathname();
  if (pathname === "/dashboard") return null;
  const bn = lang === "bn";
  const year = new Date().getFullYear();
  const links = [
    { href: "/", label: bn ? "Home" : "Home" },
    { href: "/dashboard", label: "Dashboard" },
    { href: "/settings", label: "Settings" },
    { href: "/report", label: bn ? "মাসিক Report" : "Monthly report" },
  ];
  return (
    <footer className="mt-0 bg-[#0a1f13] text-white">
      <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5">
          <div>
            <Link href="/" aria-label="Goal Tracker home" className="group inline-flex cursor-pointer items-center gap-2.5 rounded-2xl outline-none transition focus-visible:ring-2 focus-visible:ring-volt-400">
              <Logo size={34} className="transition duration-300 group-hover:scale-105" />
              <span className="display text-base text-white transition group-hover:text-volt-300">
                Goal <span className="text-volt-400">Tracker</span>
              </span>
            </Link>
            <p className="mt-2 text-sm text-cream-100/60">{t(lang, "tagline")}</p>
          </div>
          <nav aria-label={bn ? "Footer link" : "Footer links"} className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold text-cream-100/85">
            {links.map((link) => (
              <Link key={link.href} href={link.href} className="rounded-lg py-1 outline-none transition hover:text-volt-300 focus-visible:ring-2 focus-visible:ring-volt-400">
                {link.label}
              </Link>
            ))}
            <a href="https://all-in-one-eight-pied.vercel.app/" target="_blank" rel="noopener noreferrer" className="rounded-lg py-1 outline-none transition hover:text-volt-300 focus-visible:ring-2 focus-visible:ring-volt-400">
              VersityReport <span aria-hidden="true">↗</span>
            </a>
          </nav>
        </div>
        <div className="mt-5 flex flex-wrap gap-x-4 gap-y-1 border-t border-white/10 pt-4 text-xs font-medium text-cream-100/45">
          <span>© {year} Goal Tracker</span>
          <span className="sm:ml-auto">{bn ? "Browser + Server-এ Data Save থাকে" : "Data saved in browser + server"}</span>
        </div>
      </div>
    </footer>
  );
}
