"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { bnDigits } from "@/lib/stats";

// Homepage feature cards in ONE horizontal row: smaller equal-height cards
// that advance one by one (auto every 3.5s, pause on hover/touch/focus),
// with arrows, dots, swipe/drag scroll and keyboard support. The strip
// scrolls internally only — the page never overflows sideways.
export default function FeatureStrip({ lang }) {
  const bn = lang === "bn";
  const stripRef = useRef(null);
  const pausedRef = useRef(false);
  const resumeTimerRef = useRef(null);
  const indexRef = useRef(0);
  const programmaticUntilRef = useRef(0);
  const [index, setIndex] = useState(0);

  const cards = [
    {
      key: "weekly",
      className: "pitch-art text-white",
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
      className: "bg-volt-400 text-ink-900",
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
      className: "panel",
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
      className: "panel",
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
      className: "bg-ember-500 text-white",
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

  const goTo = useCallback((next, behavior = "smooth") => {
    const strip = stripRef.current;
    if (!strip) return;
    const total = strip.children.length;
    const target = ((next % total) + total) % total;
    const card = strip.children[target];
    if (!card) return;
    const left = card.getBoundingClientRect().left - strip.getBoundingClientRect().left + strip.scrollLeft - 4;
    programmaticUntilRef.current = Date.now() + 800;
    strip.scrollTo({ left: Math.max(0, left), behavior });
    indexRef.current = target;
    setIndex(target);
  }, []);

  // Auto-advance one card at a time; pause on hover/touch/focus and when
  // the tab is hidden; never auto-move for prefers-reduced-motion.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      if (pausedRef.current || document.hidden) return;
      const strip = stripRef.current;
      const atEnd = strip && strip.scrollLeft >= strip.scrollWidth - strip.clientWidth - 4;
      goTo(atEnd && indexRef.current > 0 ? 0 : indexRef.current + 1);
    }, 3500);
    return () => clearInterval(timer);
  }, [goTo]);

  useEffect(() => () => clearTimeout(resumeTimerRef.current), []);

  function pause() {
    clearTimeout(resumeTimerRef.current);
    pausedRef.current = true;
  }
  function resume(delay = 0) {
    clearTimeout(resumeTimerRef.current);
    if (delay > 0) {
      resumeTimerRef.current = setTimeout(() => { pausedRef.current = false; }, delay);
    } else {
      pausedRef.current = false;
    }
  }

  // Keep dots in sync when the user swipes/drags the strip.
  function onScroll() {
    const strip = stripRef.current;
    if (!strip || Date.now() < programmaticUntilRef.current) return;
    if (strip.scrollLeft >= strip.scrollWidth - strip.clientWidth - 4) {
      const last = strip.children.length - 1;
      if (last !== indexRef.current) { indexRef.current = last; setIndex(last); }
      return;
    }
    const stripLeft = strip.getBoundingClientRect().left;
    let nearest = 0;
    let best = Infinity;
    [...strip.children].forEach((card, i) => {
      const distance = Math.abs(card.getBoundingClientRect().left - stripLeft);
      if (distance < best) { best = distance; nearest = i; }
    });
    if (nearest !== indexRef.current) {
      indexRef.current = nearest;
      setIndex(nearest);
    }
  }

  function onKeyDown(event) {
    if (event.key === "ArrowRight") { event.preventDefault(); pause(); goTo(indexRef.current + 1); resume(4000); }
    if (event.key === "ArrowLeft") { event.preventDefault(); pause(); goTo(indexRef.current - 1); resume(4000); }
  }

  return (
    <div
      className="relative"
      onPointerEnter={pause}
      onPointerLeave={() => resume()}
      onFocus={pause}
      onBlur={() => resume()}
      onTouchStart={pause}
      onTouchEnd={() => resume(4000)}
    >
      <div
        ref={stripRef}
        data-testid="feature-strip"
        tabIndex={0}
        role="region"
        aria-label={bn ? "সুবিধার কার্ড — পাশে টেনে বা তীর চিহ্নে দেখুন" : "Feature cards — swipe or use the arrows"}
        onScroll={onScroll}
        onKeyDown={onKeyDown}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-1 pb-2 pt-1 [mask-image:linear-gradient(to_right,transparent,black_28px,black_calc(100%-28px),transparent)] [scrollbar-width:none] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-volt-500 [&::-webkit-scrollbar]:hidden"
      >
        {cards.map((card) => (
          <article
            key={card.key}
            data-testid="feature-card"
            className={`h-[272px] w-[84vw] max-w-[356px] shrink-0 snap-start rounded-[1.75rem] p-6 shadow-[0_20px_44px_-26px_rgba(7,19,13,0.55)] sm:h-[284px] sm:w-[356px] ${card.className}`}
          >
            {card.content}
          </article>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between px-1">
        <div className="flex items-center gap-1.5" role="tablist" aria-label={bn ? "কার্ড বেছে নিন" : "Choose a card"}>
          {cards.map((card, i) => (
            <button
              key={card.key}
              type="button"
              data-testid="feature-dot"
              aria-label={`${bn ? "কার্ড" : "Card"} ${bnDigits(i + 1, lang)}`}
              aria-current={index === i ? "true" : undefined}
              onClick={() => { pause(); goTo(i); resume(4000); }}
              className={`h-2.5 rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-volt-500 ${index === i ? "w-8 bg-ink-900" : "w-2.5 bg-ink-900/25 hover:bg-ink-900/45"}`}
            />
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="feature-prev"
            aria-label={bn ? "আগের কার্ড" : "Previous card"}
            onClick={() => { pause(); goTo(indexRef.current - 1); resume(4000); }}
            className="grid h-10 w-10 place-items-center rounded-full border border-ink-900/20 bg-cream-50 text-lg font-black text-ink-900 transition hover:border-ink-900 hover:bg-volt-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-volt-500"
          >
            ←
          </button>
          <button
            type="button"
            data-testid="feature-next"
            aria-label={bn ? "পরের কার্ড" : "Next card"}
            onClick={() => { pause(); goTo(indexRef.current + 1); resume(4000); }}
            className="grid h-10 w-10 place-items-center rounded-full border border-ink-900/20 bg-cream-50 text-lg font-black text-ink-900 transition hover:border-ink-900 hover:bg-volt-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-volt-500"
          >
            →
          </button>
        </div>
      </div>
    </div>
  );
}
