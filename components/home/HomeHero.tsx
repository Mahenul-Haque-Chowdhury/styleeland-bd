// components/home/HomeHero.tsx
import Image from "next/image";
import Link from "next/link";
import { HeroCarousel } from "@/components/HeroCarousel";
import type { HeroSlideData, Product } from "@/lib/products";
import { priceToNumber, formatTk } from "@/lib/products";

/**
 * Split hero: a navy brand panel on the left, and on the right either the
 * admin's hero slides or, when none are set, a badge + product showcase.
 */
export function HomeHero({ slides, featured }: { slides: HeroSlideData[]; featured: Product[] }) {
  const picks = featured.filter((p) => p.image).slice(0, 2);

  return (
    <section className="px-3 pt-3 sm:px-5 sm:pt-5">
      <div className="mx-auto grid max-w-[1600px] gap-3 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-4">
        {/* Brand panel */}
        <div className="relative flex min-h-[460px] flex-col justify-between overflow-hidden rounded-[28px] bg-ink p-7 text-paper sm:p-10 lg:min-h-[600px] lg:p-12">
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

          <div className="relative">
            <span className="inline-flex items-center gap-2 rounded-full bg-paper/10 px-3.5 py-1.5 text-[12px] font-semibold text-paper/85 ring-1 ring-paper/15">
              <span className="h-1.5 w-1.5 rounded-full bg-accent-tint" />
              Stylee Land BD · Since 2018
            </span>
          </div>

          <div className="relative mt-10">
            <h1 className="m-0 font-display text-paper" style={{ fontSize: "clamp(42px,5.6vw,84px)", lineHeight: 0.98 }}>
              Everyday style,
              <br />
              <em className="font-display italic text-accent-tint">delivered</em> to your door.
            </h1>
            <p className="m-0 mt-5 max-w-[440px] text-[15.5px] leading-relaxed text-paper/70">
              Clothing and lifestyle pieces for the whole family. Pay cash when it arrives, anywhere in Bangladesh.
            </p>
            <p className="m-0 mt-2 text-[14px] text-paper/50">সারা বাংলাদেশে ক্যাশ অন ডেলিভারি</p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/shop"
                className="vs-pressable inline-flex items-center gap-2 rounded-full bg-paper px-7 py-3.5 text-[14px] font-semibold text-ink transition-colors hover:bg-accent hover:text-paper"
              >
                Shop the collection
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </Link>
              <Link
                href="/combo"
                className="vs-pressable inline-flex items-center rounded-full px-6 py-3.5 text-[14px] font-semibold text-paper ring-1 ring-paper/30 transition-colors hover:bg-paper/10"
              >
                Combo offers
              </Link>
            </div>
          </div>

          <dl className="relative mt-10 grid grid-cols-3 gap-3 border-t border-paper/15 pt-6">
            {[
              ["COD", "Pay on arrival"],
              ["64", "Districts served"],
              ["12h", "Dispatch time"],
            ].map(([k, v]) => (
              <div key={v}>
                <dt className="font-display text-[26px] leading-none text-paper sm:text-[30px]">{k}</dt>
                <dd className="m-0 mt-1.5 text-[12px] text-paper/55">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Visual panel */}
        {slides.length > 0 ? (
          <div className="min-h-[420px] lg:min-h-[600px]">
            <HeroCarousel slides={slides} compact />
          </div>
        ) : (
          <div className="relative min-h-[420px] overflow-hidden rounded-[28px] bg-gradient-to-br from-accent via-ink-soft to-ink lg:min-h-[600px]">
            <div aria-hidden className="pointer-events-none absolute right-[-10%] top-[-20%] h-[70%] w-[70%] rounded-full bg-accent-tint/30 blur-3xl" />
            <div className="absolute left-1/2 top-1/2 w-[46%] max-w-[300px] -translate-x-1/2 -translate-y-1/2 drop-shadow-2xl">
              <Image src="/styleeland-badge.png" alt="" width={600} height={600} priority className="h-auto w-full" />
            </div>
            {picks.map((p, i) => (
              <Link
                key={p.slot}
                href={`/product/${p.slot}`}
                className={`group absolute flex w-[42%] max-w-[230px] flex-col overflow-hidden rounded-[22px] bg-white shadow-menu transition-transform duration-500 hover:-translate-y-1 ${
                  i === 0 ? "bottom-6 left-6 -rotate-3 sm:bottom-10 sm:left-10" : "right-6 top-6 rotate-3 sm:right-10 sm:top-10"
                }`}
              >
                <span className="relative block aspect-[4/5] bg-paper">
                  <Image src={p.image as string} alt={p.name} fill sizes="230px" className="object-contain" />
                </span>
                <span className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                  <span className="truncate text-[12.5px] font-semibold text-ink">{p.name}</span>
                  <span className="shrink-0 text-[12.5px] font-bold tabular-nums text-accent">{formatTk(priceToNumber(p.price))}</span>
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
