"use client";
import Link from "next/link";
import CardStrip from "@/components/CardStrip";
import { TEMPLATES } from "@/lib/templates";
import { bnDigits } from "@/lib/stats";

// Goal template cards in ONE horizontal row (gt15) instead of the tall
// 3-column grid: compact equal cards advancing one by one, pause on
// hover/touch/focus, arrows + dots, swipe on mobile. Start Climbing
// keeps the same destination as before (dashboard if logged in).
export default function GoalStrip({ lang, user }) {
  const bn = lang === "bn";
  const href = user ? "/dashboard" : "/signup";

  const items = TEMPLATES.map((tpl) => {
    const blocks = tpl.blocks();
    const hours = Math.round(blocks.reduce((s, b) => s + b.minutes, 0) / 6) / 10;
    return {
      key: tpl.key,
      className: "group relative flex flex-col overflow-hidden border border-ink-900/10 bg-cream-50",
      content: (
        <>
          <div className="pitch-art relative h-32 shrink-0 text-white">
            <span className="absolute -right-3 -top-8 select-none text-[6.5rem] opacity-20 transition duration-500 group-hover:scale-110" aria-hidden="true">{tpl.icon}</span>
            <div className="relative flex h-full flex-col p-4">
              <div className="flex items-start justify-between gap-2">
                <span className="sticker bg-volt-400 text-ink-900">{tpl.icon} {tpl.key}</span>
                <span className="rounded-full bg-cream-50/95 px-2.5 py-1 text-[11px] font-black text-ink-900">★ {bnDigits(blocks.length, lang)} {bn ? "কাজ/দিন" : "blocks/day"}</span>
              </div>
              <div className="mt-auto flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.25em] text-volt-300">{bn ? "Day by Day" : "Day by day"}</p>
                  <h3 className="display mt-0.5 line-clamp-2 text-lg leading-tight text-white">{bn ? tpl.titleBn : tpl.titleEn}</h3>
                </div>
                <p className="shrink-0 rounded-2xl bg-ember-500 px-2.5 py-1.5 text-center leading-none text-white shadow-lg">
                  <span className="block text-sm font-black">{bn ? `${bnDigits(hours, lang)} ঘণ্টা` : `${hours} hours`}</span>
                  <span className="mt-0.5 block text-[9px] font-bold uppercase tracking-widest">{bn ? "প্রতিদিন" : "per day"}</span>
                </p>
              </div>
            </div>
          </div>
          <div className="flex flex-1 flex-col p-4">
            <p className="line-clamp-2 min-h-10 text-sm leading-relaxed text-ink-900/60">{bn ? tpl.descBn : tpl.descEn}</p>
            <div className="mb-4 mt-2.5 flex flex-nowrap gap-1.5 overflow-hidden text-[11px] font-bold text-ink-900/70">
              {blocks.slice(0, 3).map((b) => (
                <span key={b.title} className="shrink-0 whitespace-nowrap rounded-full bg-volt-400/25 px-2.5 py-1 text-ink-800">✓ {b.title}</span>
              ))}
            </div>
            <Link href={href} data-testid="goal-start" className="btn-dark mt-auto w-full px-5 py-2.5 text-sm">
              <span>{bn ? "শুরু করুন" : "Start climbing"}</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-volt-400 font-black text-ink-900 transition group-hover:translate-x-1">→</span>
            </Link>
          </div>
        </>
      ),
    };
  });

  return (
    <CardStrip
      lang={lang}
      items={items}
      testId="goal-strip"
      intervalMs={4000}
      cardClassName="h-[324px] w-[84vw] max-w-[360px] sm:w-[360px]"
      ariaLabel={bn ? "Goal কার্ড — পাশে টেনে বা তীর চিহ্নে দেখুন" : "Goal cards — swipe or use the arrows"}
    />
  );
}
