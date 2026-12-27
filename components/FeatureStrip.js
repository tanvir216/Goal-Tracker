"use client";
import CardStrip from "@/components/CardStrip";
import { bnDigits } from "@/lib/stats";

// Homepage feature cards in ONE horizontal row (shared CardStrip shell):
// smaller equal-height cards advancing one by one, pause on hover.
export default function FeatureStrip({ lang }) {
  const bn = lang === "bn";
  const cards = [
    {
      key: "weekly",
      className: "pitch-art p-6 text-white",
      content: (
        <div className="relative flex h-full flex-col">
          <span className="sticker self-start bg-volt-400 text-ink-900">{bn ? "সাপ্তাহিক Report" : "Weekly report"}</span>
          <h3 className="headline mt-4 text-2xl sm:text-[1.7rem]">
            {bn ? "এই সপ্তাহে কত ঘণ্টা? আগের সপ্তাহের চেয়ে বেশি?" : "How many hours this week? More than last week?"}
          </h3>
          <p className="mt-auto pt-3 text-sm leading-relaxed text-cream-100/75">
            {bn
              ? "প্রতিদিনের টিক থেকে সপ্তাহের মোট ঘণ্টা, Goal অনুযায়ী ভাগ, সেরা দিন আর আগের সপ্তাহের সঙ্গে তুলনা — সব এক Report-এ, Copy করে Share-ও করা যায়।"
              : "Daily ticks become weekly totals, a per-goal split, your best day and a last-week comparison — one report you can copy and share."}
          </p>
        </div>
      ),
    },
    {
      key: "streak",
      className: "bg-volt-400 p-6 text-ink-900",
      content: (
        <div className="flex h-full flex-col">
          <p className="display text-5xl">🔥 {bnDigits(12, lang)}</p>
          <h3 className="headline mt-3 text-2xl">{bn ? "দিনের ধারা" : "Day streak"}</h3>
          <p className="mt-auto pt-3 text-sm font-semibold leading-relaxed text-ink-900/70">
            {bn ? "Streak, Calendar আর Badge — ধারা ভাঙতে মন চাইবে না।" : "Streaks, a calendar and badges make the chain hard to break."}
          </p>
        </div>
      ),
    },
    {
      key: "timer",
      className: "panel p-6",
      content: (
        <div className="flex h-full flex-col">
          <p className="display text-4xl text-ember-500">⏱️ {bnDigits("25m", lang)}</p>
          <h3 className="headline mt-3 text-2xl text-ink-900">{bn ? "Focus Timer" : "Focus timer"}</h3>
          <p className="mt-auto pt-3 text-sm leading-relaxed text-ink-900/60">
            {bn ? `${bnDigits("15, 25, 45", lang)} বা ${bnDigits(60, lang)} মিনিটের Timer চালিয়ে মন দিয়ে কাজ করুন।` : "Run a 15, 25, 45 or 60 minute timer and work with focus."}
          </p>
        </div>
      ),
    },
    {
      key: "ielts",
      className: "panel p-6",
      content: (
        <div className="flex h-full flex-col">
          <p className="display text-4xl text-ink-900">🎓 {bnDigits("8.0", lang)}</p>
          <h3 className="headline mt-3 text-2xl text-ink-900">{bn ? "IELTS অংশ" : "IELTS section"}</h3>
          <p className="mt-auto pt-3 text-sm leading-relaxed text-ink-900/60">
            {bn ? "Score, দুর্বল Skill, Grammar, Vocabulary, Error Log আর Roadmap।" : "Scores, weakest skills, grammar, vocabulary, error log and roadmap."}
          </p>
        </div>
      ),
    },
    {
      key: "language",
      className: "bg-ember-500 p-6 text-white",
      content: (
        <div className="flex h-full flex-col">
          <p className="display text-4xl">{bn ? "দুই ভাষা" : "BN / EN"}</p>
          <h3 className="headline mt-3 text-2xl">{bn ? "বাংলা ও English" : "Bangla & English"}</h3>
          <p className="mt-auto pt-3 text-sm font-semibold leading-relaxed text-white/85">
            {bn ? "এক Click-এ ভাষা বদলান, পছন্দ Browser-এ Save থাকে।" : "Switch language in one click; your choice is saved in the browser."}
          </p>
        </div>
      ),
    },
  ];
  return (
    <CardStrip
      lang={lang}
      items={cards}
      testId="feature-strip"
      intervalMs={3500}
      ariaLabel={bn ? "সুবিধার কার্ড — পাশে টেনে বা তীর চিহ্নে দেখুন" : "Feature cards — swipe or use the arrows"}
    />
  );
}
