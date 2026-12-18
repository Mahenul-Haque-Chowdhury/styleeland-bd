"use client";

import { useEffect, useState } from "react";
import Image, { getImageProps } from "next/image";
import { mobileVariantUrl } from "@/lib/heroImage";
import { ImagePlaceholder } from "./ImagePlaceholder";
import type { HeroSlideData } from "@/lib/products";

const scrim = "linear-gradient(to top,rgba(6,22,44,.78) 0%,rgba(6,22,44,.25) 45%,rgba(6,22,44,0) 75%)";

export function HeroCarousel({
  slides,
  autoplay = true,
  compact = false,
}: {
  slides: HeroSlideData[];
  autoplay?: boolean;
  /** Fill a parent grid cell instead of rendering its own full-width band. */
  compact?: boolean;
}) {
  const [slide, setSlide] = useState(0);
  const count = slides.length;
  // In compact mode the home hero panel owns the page's <h1>.
  const Title = compact ? "h2" : "h1";

  useEffect(() => {
    if (!autoplay || count < 2) return;
    const t = setInterval(() => setSlide((n) => (n + 1) % count), 6500);
    return () => clearInterval(t);
  }, [autoplay, count]);

  if (count === 0) return null;

  return (
    <section className={compact ? "h-full" : "px-3 pt-3 sm:px-5 sm:pt-5"}>
      <div className={`relative mx-auto overflow-hidden rounded-[28px] bg-ink ${compact ? "h-full" : "max-w-[1600px]"}`}>
        {slides.map((s, i) => (
          <div
            key={s.id}
            aria-hidden={i !== slide}
            className={`relative w-full ${compact ? "h-full min-h-[420px]" : "h-[56vh] max-h-[540px] min-h-[360px]"} transition-opacity duration-1000 ease-out ${
              i === slide ? "opacity-100" : "pointer-events-none absolute inset-0 opacity-0"
            }`}
            onContextMenu={(e) => s.image && e.preventDefault()}
          >
            {s.image ? (
              <HeroImage
                src={s.image}
                alt={s.eyebrow || s.title || ""}
                priority={i === 0}
                className={`select-none object-cover transition-transform duration-[7000ms] ease-out [-webkit-touch-callout:none] ${
                  i === slide ? "scale-100" : "scale-[1.06]"
                }`}
              />
            ) : (
              <ImagePlaceholder label="Hero banner, 1920x840" />
            )}
            <div className="pointer-events-none absolute inset-0" style={{ background: scrim }} />
            {/* Phones: text covers more of the picture, so deepen the fade behind it. */}
            {s.image && (
              <div
                className="pointer-events-none absolute inset-0 md:hidden"
                style={{ background: "linear-gradient(to top,rgba(6,22,44,.92) 0%,rgba(6,22,44,.7) 38%,rgba(6,22,44,0) 70%)" }}
              />
            )}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-5 p-6 sm:p-10 md:p-14">
              {s.eyebrow && <span className="eyebrow !text-accent-tint">{s.eyebrow}</span>}
              {s.title && (
                <Title
                  className="m-0 max-w-[14ch] whitespace-pre-line font-display text-paper"
                  style={{ fontSize: compact ? "clamp(34px,4vw,60px)" : "clamp(36px,5vw,76px)", lineHeight: 0.98 }}
                >
                    {s.title}
                </Title>
              )}
              <div className="flex flex-wrap items-end justify-between gap-5">
                {s.copy && <p className="m-0 max-w-[420px] text-[15px] leading-relaxed text-paper/75">{s.copy}</p>}
                {s.ctaLabel && s.ctaHref && (
                  <a
                    href={s.ctaHref}
                    className="vs-pressable pointer-events-auto inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-paper px-7 py-3.5 text-[13px] font-semibold text-ink transition-colors hover:bg-accent hover:text-paper"
                  >
                    {s.ctaLabel}
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </a>
                )}
              </div>
            </div>
          </div>
        ))}

        {count > 1 && (
          <div className="absolute right-6 top-6 z-3 flex items-center gap-3 rounded-full bg-ink/35 px-4 py-2 backdrop-blur-md sm:right-10 sm:top-10">
            <span className="text-[12px] font-semibold tabular-nums text-paper">
              {String(slide + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
            </span>
            <div className="flex gap-1.5">
              {slides.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setSlide(i)}
                  aria-label={`Go to slide ${i + 1}`}
                  className={`h-1.5 rounded-full border-none p-0 transition-all duration-500 ${
                    slide === i ? "w-6 bg-paper" : "w-1.5 bg-paper/40"
                  }`}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * Art-directed hero image: uploads made through the admin have a phone crop
 * next to them (x.webp + x-m.webp, see lib/imageOptimize), served below 768px
 * via <picture>. Older or external images fall back to a single <img>.
 */
function HeroImage({ src, alt, priority, className }: { src: string; alt: string; priority: boolean; className: string }) {
  const mobile = mobileVariantUrl(src);
  const common = { alt, fill: true, sizes: "100vw", priority, draggable: false, className } as const;
  if (!mobile) return <Image src={src} {...common} alt={alt} />;
  const { props: desktop } = getImageProps({ src, ...common });
  const { props: phone } = getImageProps({ src: mobile, ...common });
  return (
    <picture>
      <source media="(max-width: 767px)" srcSet={phone.srcSet ?? phone.src} />
      <img {...desktop} alt={alt} />
    </picture>
  );
}
