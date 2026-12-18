// components/home/HomeHero.tsx
import Image from "next/image";
import Link from "next/link";
import { thumbUrl } from "@/lib/heroImage";
import { HeroCarousel } from "@/components/HeroCarousel";
import type { HeroSlideData, Product } from "@/lib/products";
import { priceToNumber, formatTk } from "@/lib/products";

/**
 * Split hero: a navy brand panel on the left, and on the right either the
 * admin's hero slides or, when none are set, a badge + product showcase.
 */
export function HomeHero({ slides, featured }: { slides: HeroSlideData[]; featured: Product[] }) {
  // Admin slides, when set, take the whole hero.
  if (slides.length > 0) return <HeroCarousel slides={slides} />;

  const picks = featured.filter((p) => p.image).slice(0, 2);

  return (
    <section className="px-3 pt-3 sm:px-5 sm:pt-5">
      <div className="mx-auto max-w-[1600px]">
        {/* Brand panel */}
        <div className="relative grid overflow-hidden rounded-[24px] bg-ink px-5 py-6 text-paper sm:p-8 lg:min-h-[300px] lg:grid-cols-[minmax(0,1fr)_minmax(0,0.6fr)] lg:px-12 lg:py-9">
          <div aria-hidden className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-accent/45 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -bottom-40 right-0 h-96 w-96 rounded-full bg-ink-soft blur-3xl" />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[.07]"
            style={{
              backgroundImage: "radial-gradient(circle at 1px 1px, #f4f6f9 1px, transparent 0)",
              backgroundSize: "22px 22px",
            }}
          />

          <div className="relative z-[1] flex flex-col justify-between">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-paper/10 px-3.5 py-1.5 text-[12px] font-semibold text-paper/85 ring-1 ring-paper/15">
              <span className="h-1.5 w-1.5 rounded-full bg-accent-tint" />
              Stylee Land BD · Since 2018
            </span>
          </div>

          <div className="relative mt-5 sm:mt-6">
            <h1 className="m-0 font-display text-paper" style={{ fontSize: "clamp(30px,3.6vw,54px)", lineHeight: 1.02 }}>
              Everyday style,
              <br />
              <em className="font-display italic text-accent-tint">delivered</em> to your door.
            </h1>
            <p className="m-0 mt-3 hidden max-w-[460px] text-[15px] leading-relaxed text-paper/70 sm:block">
              Clothing and lifestyle pieces for the whole family. Pay cash when it arrives, anywhere in Bangladesh.
            </p>
            <p className="m-0 mt-2 text-[13.5px] text-paper/55">সারা বাংলাদেশে ক্যাশ অন ডেলিভারি</p>

            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link prefetch={false}
                href="/shop"
                className="vs-pressable inline-flex items-center gap-2 rounded-full bg-paper px-6 py-3 text-[14px] font-semibold text-ink transition-colors hover:bg-accent hover:text-paper"
              >
                Shop now
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </Link>
              <Link prefetch={false}
                href="/combo"
                className="vs-pressable inline-flex items-center rounded-full px-5 py-3 text-[14px] font-semibold text-paper ring-1 ring-paper/30 transition-colors hover:bg-paper/10"
              >
                Combo offers
              </Link>
            </div>
          </div>

          </div>

          {/* Badge + product showcase, inside the same panel */}
          <div className="relative hidden min-h-[240px] lg:block">
            <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 h-[120%] w-[120%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/30 blur-3xl" />
            <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[88%] -translate-x-1/2 -translate-y-1/2 rounded-full ring-1 ring-paper/10" />
            <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[66%] -translate-x-1/2 -translate-y-1/2 rounded-full ring-1 ring-paper/15" />
            <div className="absolute left-1/2 top-1/2 w-[44%] max-w-[220px] -translate-x-1/2 -translate-y-1/2 drop-shadow-2xl">
              <Image src="/styleeland-badge.png" alt="" width={600} height={600} className="h-auto w-full" />
            </div>
            {picks.map((p, i) => (
              <Link prefetch={false}
                key={p.slot}
                href={`/product/${p.slot}`}
                className={`group absolute flex w-[40%] max-w-[210px] flex-col overflow-hidden rounded-[22px] bg-white shadow-menu transition-transform duration-500 hover:-translate-y-1 ${
                  i === 0 ? "bottom-0 left-0 -rotate-3" : "right-0 top-0 rotate-3"
                }`}
              >
                <span className="relative block aspect-square bg-paper">
                  <Image src={thumbUrl(p.image as string)} alt={p.name} fill sizes="210px" className="object-cover" />
                </span>
                <span className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                  <span className="truncate text-[12.5px] font-semibold text-ink">{p.name}</span>
                  <span className="shrink-0 text-[12.5px] font-bold tabular-nums text-accent">{formatTk(priceToNumber(p.price))}</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
