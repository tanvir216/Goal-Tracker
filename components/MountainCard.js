"use client";
import { bnDigits } from "@/lib/stats";
import { MOUNTAIN_PATH, mountainPoint } from "@/lib/mountain";

// Mountain card for the Today screen: ticking tasks raises the percentage
// and the orange dot climbs the path toward the summit flag.
export default function MountainCard({ pct, streakDays, todayLabel, weekLabel, title, lang, restLabel }) {
  const point = mountainPoint(pct);
  const pathD = MOUNTAIN_PATH.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");
  return (
    <section
      aria-label={lang === "bn" ? "আজকের অগ্রগতি" : "Today's progress"}
      className="relative overflow-hidden rounded-[1.6rem] text-white shadow-[0_24px_50px_-28px_rgba(16,20,18,0.55)]"
      style={{ background: "linear-gradient(150deg, #3A1E08 0%, #2E7D5F 55%, #256B52 130%)" }}
    >
      <svg viewBox="0 0 320 170" className="block h-36 w-full sm:h-44 lg:h-52" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <circle cx="282" cy="30" r="13" fill="#DDF491" opacity="0.9" />
        <path d="M-10 170 L90 70 L150 118 L215 38 L330 170 Z" fill="#2E7D5F" opacity="0.85" />
        <path d="M60 170 L180 52 L250 112 L330 170 Z" fill="#9A4E16" opacity="0.8" />
        <path d="M196 62 L215 38 L234 62 L224 56 L215 64 L206 56 Z" fill="#FCF6EF" opacity="0.95" />
        <path d={pathD} fill="none" stroke="#FCF6EF" strokeWidth="2.5" strokeDasharray="1 7" strokeLinecap="round" opacity="0.85" />
        <g style={{ transform: `translate(${point.x}px, ${point.y}px)`, transition: "transform 0.9s cubic-bezier(0.22, 1, 0.36, 1)" }}>
          <circle r="10" fill="#DDF491" opacity="0.35" />
          <circle r="5.5" fill="#DDF491" stroke="#F4F2E5" strokeWidth="2" data-testid="mountain-dot" />
        </g>
        <g transform="translate(282 28)">
          <line x1="0" y1="0" x2="0" y2="-16" stroke="#FCF6EF" strokeWidth="2" />
          <path d="M0 -16 L12 -12.5 L0 -9 Z" fill="#DDF491" />
        </g>
      </svg>
      <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-4 sm:p-5">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-cream-100/85">{title}</p>
          <p className="display mt-0.5 text-3xl leading-none text-white sm:text-4xl">
            {bnDigits(Math.round(pct), lang)}%
            <span className="ml-2 align-middle text-xs font-semibold text-cream-100/75">
              {lang === "bn" ? "আজকের কাজ" : "of today"}
            </span>
          </p>
          {restLabel && <p className="mt-1.5 inline-block rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold">🌙 {restLabel}</p>}
        </div>
        <span className="shrink-0 rounded-full bg-[#C25E1E] px-3 py-1.5 text-sm font-bold text-white shadow">
          🔥 {bnDigits(streakDays, lang)} {lang === "bn" ? "দিন" : "days"}
        </span>
      </div>
      <div className="absolute inset-x-0 bottom-0 flex gap-2 p-4 pt-0 sm:p-5 sm:pt-0">
        <span className="rounded-full bg-black/25 px-3 py-1 text-xs font-semibold text-cream-100">
          {lang === "bn" ? "আজ" : "Today"} · {todayLabel}
        </span>
        <span className="rounded-full bg-black/25 px-3 py-1 text-xs font-semibold text-cream-100">
          {lang === "bn" ? "এই সপ্তাহ" : "This week"} · {weekLabel}
        </span>
      </div>
    </section>
  );
}
