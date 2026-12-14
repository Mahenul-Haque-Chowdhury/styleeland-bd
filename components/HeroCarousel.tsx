"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Bebas_Neue } from "next/font/google";
import { ImagePlaceholder } from "./ImagePlaceholder";
import type { HeroSlideData } from "@/lib/products";

// Hero headline only -- kept separate from the site's --font-display so
// every other heading (product names, section titles, page titles) stays
// on Big Shoulders and only the hero's big text changes.
const bebasNeue = Bebas_Neue({ subsets: ["latin"], weight: ["400"] });

const scrim = "linear-gradient(90deg,rgba(46,26,71,.82) 0%,rgba(46,26,71,.35) 55%,rgba(46,26,71,0) 100%)";
const ctaStyle = "bg-paper text-ink hover:bg-accent hover:text-paper";

export function HeroCarousel({ slides, autoplay = true }: { slides: HeroSlideData[]; autoplay?: boolean }) {
  const [slide, setSlide] = useState(0);
  const count = slides.length;

  useEffect(() => {
    if (!autoplay || count < 2) return;
    const t = setInterval(() => setSlide((n) => (n + 1) % count), 6500);
    return () => clearInterval(t);
  }, [autoplay, count]);

  if (count === 0) return null;

  return (
    <section className="relative overflow-hidden bg-ink">
      <div
        className="flex transition-transform duration-700 ease-[cubic-bezier(.7,0,.2,1)]"
        style={{ width: `${count * 100}%`, transform: `translateX(-${slide * (100 / count)}%)` }}
      >
        {slides.map((s) => (
          <div
            key={s.id}
            className="relative h-110 w-full sm:h-140 md:h-165"
            style={{ width: `${100 / count}%` }}
            onContextMenu={(e) => s.image && e.preventDefault()}
          >
            {s.image ? (
              <Image
                src={s.image}
                alt={s.eyebrow || s.title || ""}
                fill
                priority={s.id === slides[0]?.id}
                sizes="100vw"
                draggable={false}
                className="select-none object-cover [-webkit-touch-callout:none]"
              />
            ) : (
              <ImagePlaceholder label="Hero banner, 1920x840" />
            )}
            <div className="pointer-events-none absolute inset-0" style={{ background: scrim }} />
            <div className="pointer-events-none absolute inset-0 mx-auto flex max-w-[1600px]">
              <div className="flex max-w-[760px] flex-col justify-center gap-5" style={{ padding: "0 20px" }}>
                {s.eyebrow && (
                  <span className="text-[11.5px] font-bold uppercase tracking-[.28em] text-accent-tint">{s.eyebrow}</span>
                )}
                {s.title && (
                  <h1
                    className={`${bebasNeue.className} m-0 whitespace-pre-line uppercase tracking-[.01em] text-paper`}
                    style={{ fontSize: "clamp(42px,6.2vw,86px)", lineHeight: 0.92 }}
                  >
                    {s.title}
                  </h1>
                )}
                {s.copy && <p className="m-0 max-w-[400px] text-base text-paper/72">{s.copy}</p>}
                {s.ctaLabel && s.ctaHref && (
                  <a
                    href={s.ctaHref}
                    className={`pointer-events-auto self-start whitespace-nowrap px-7.5 py-[15px] text-xs font-bold uppercase tracking-[.18em] transition-colors ${ctaStyle}`}
                  >
                    {s.ctaLabel}
                  </a>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {count > 1 && (
        <>
          <div className="absolute inset-x-0 bottom-5.5 z-3 flex justify-center gap-2">
            {slides.map((_, i) => (
              <button
                key={i}
                onClick={() => setSlide(i)}
                aria-label={`Go to slide ${i + 1}`}
                className="vs-pressable h-[3px] w-8.5 border-none p-0 transition-colors duration-300"
                style={{ background: slide === i ? "#f7f5fa" : "rgba(247,246,243,.35)" }}
              />
            ))}
          </div>

          <div className="vs-desk absolute bottom-5 right-6 z-4 flex gap-2">
            <button
              onClick={() => setSlide((n) => (n + count - 1) % count)}
              aria-label="Previous slide"
              className="vs-pressable flex h-11 w-11 items-center justify-center border border-white/35 bg-ink/30 text-lg text-paper transition-colors hover:bg-paper hover:text-ink"
            >
              ‹
            </button>
            <button
              onClick={() => setSlide((n) => (n + 1) % count)}
              aria-label="Next slide"
              className="vs-pressable flex h-11 w-11 items-center justify-center border border-white/35 bg-ink/30 text-lg text-paper transition-colors hover:bg-paper hover:text-ink"
            >
              ›
            </button>
          </div>
        </>
      )}
    </section>
  );
}
