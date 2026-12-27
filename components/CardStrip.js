"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { bnDigits } from "@/lib/stats";

// Shared one-row card strip (gt14 feature cards + gt15 goal cards):
// equal cards that advance one by one (auto, pause on hover/touch/focus),
// with arrows, dots, swipe/drag scroll and keyboard support. The strip
// scrolls internally only — the page never overflows sideways.
export default function CardStrip({
  lang,
  items,
  testId = "card-strip",
  ariaLabel,
  intervalMs = 4000,
  cardClassName = "h-[272px] w-[84vw] max-w-[356px] sm:h-[284px] sm:w-[356px]",
}) {
  const bn = lang === "bn";
  const stripRef = useRef(null);
  const pausedRef = useRef(false);
  const resumeTimerRef = useRef(null);
  const indexRef = useRef(0);
  const programmaticUntilRef = useRef(0);
  const [index, setIndex] = useState(0);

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
    }, intervalMs);
    return () => clearInterval(timer);
  }, [goTo, intervalMs]);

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
        data-testid={testId}
        tabIndex={0}
        role="region"
        aria-label={ariaLabel}
        onScroll={onScroll}
        onKeyDown={onKeyDown}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-1 pb-2 pt-1 [mask-image:linear-gradient(to_right,transparent,black_28px,black_calc(100%-28px),transparent)] [scrollbar-width:none] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-volt-500 [&::-webkit-scrollbar]:hidden"
      >
        {items.map((item) => (
          <article
            key={item.key}
            data-testid={`${testId}-card`}
            className={`shrink-0 snap-start rounded-[1.75rem] shadow-[0_20px_44px_-26px_rgba(7,19,13,0.55)] ${cardClassName} ${item.className || ""}`}
          >
            {item.content}
          </article>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between px-1">
        <div className="flex items-center gap-1.5" role="tablist" aria-label={bn ? "কার্ড বেছে নিন" : "Choose a card"}>
          {items.map((item, i) => (
            <button
              key={item.key}
              type="button"
              data-testid={`${testId}-dot`}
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
            data-testid={`${testId}-prev`}
            aria-label={bn ? "আগের কার্ড" : "Previous card"}
            onClick={() => { pause(); goTo(indexRef.current - 1); resume(4000); }}
            className="grid h-10 w-10 place-items-center rounded-full border border-ink-900/20 bg-cream-50 text-lg font-black text-ink-900 transition hover:border-ink-900 hover:bg-volt-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-volt-500"
          >
            ←
          </button>
          <button
            type="button"
            data-testid={`${testId}-next`}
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
