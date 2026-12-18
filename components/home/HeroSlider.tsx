"use client";

import { Children, useEffect, useRef, useState, type ReactNode } from "react";

// Start moving soon after the page opens, then give each slide time to be read.
const FIRST_MS = 1500;
const AUTOPLAY_MS = 5000;

/**
 * Home hero slider. Each child is one slide. Built on native scroll snapping,
 * so phones swipe it and it still works before the script loads.
 */
export function HeroSlider({ children }: { children: ReactNode }) {
  const slides = Children.toArray(children);
  const count = slides.length;
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const started = useRef(false);

  function go(to: number) {
    const el = track.current;
    if (!el) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: ((to + count) % count) * el.clientWidth, behavior: calm ? "instant" : "smooth" });
  }

  useEffect(() => {
    if (count < 2 || paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => {
      started.current = true;
      const el = track.current;
      if (el) el.scrollTo({ left: ((index + 1) % count) * el.clientWidth, behavior: "smooth" });
    }, started.current ? AUTOPLAY_MS : FIRST_MS);
    return () => clearTimeout(t);
  }, [index, paused, count]);

  const arrow = "vs-pressable flex h-9 w-9 items-center justify-center rounded text-ink hover:bg-paper focus-visible:outline-2 focus-visible:outline-ink";

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured"
      className="relative"
      // Hold still for keyboard users and during a swipe. Resting the mouse on
      // the hero does not stop it; hovering the arrows does.
      onFocus={(e) => e.target.matches(":focus-visible") && setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
      onTouchCancel={() => setPaused(false)}
    >
      <div
        ref={track}
        onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
      >
        {slides.map((s, i) => (
          <div key={i} role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${count}`} className="relative w-full flex-none snap-start snap-always">
            {s}
          </div>
        ))}
      </div>

      {count > 1 && (
        <div onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} className="absolute bottom-3 left-1/2 z-3 flex -translate-x-1/2 items-center lg:left-[max(20px,calc((100%-1400px)/2+20px))] lg:translate-x-0 rounded bg-white px-1 shadow-[0_2px_10px_rgba(22,24,29,.14)]">
          <button type="button" onClick={() => go(index - 1)} aria-label="Previous slide" className={arrow}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
              <path d="M15 6l-6 6 6 6" />
            </svg>
          </button>
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => go(i)}
              aria-label={`Go to slide ${i + 1}`}
              aria-current={i === index}
              className="flex h-9 items-center px-1"
            >
              <span className={`block h-1.5 rounded-full transition-all duration-300 ${i === index ? "w-6 bg-ink" : "w-2.5 bg-muted-2/50"}`} />
            </button>
          ))}
          <button type="button" onClick={() => go(index + 1)} aria-label="Next slide" className={arrow}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
              <path d="M9 6l6 6-6 6" />
            </svg>
          </button>
        </div>
      )}
    </section>
  );
}
