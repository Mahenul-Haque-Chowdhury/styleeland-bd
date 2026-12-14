import Link from "next/link";
import { HeroCarousel } from "@/components/HeroCarousel";
import { CategoryRail } from "@/components/CategoryRail";
import { ProductCard } from "@/components/ProductCard";
import { TrustRow } from "@/components/TrustRow";
import { getProductsGroupedByGroup, getHeroSlides } from "@/lib/products";

// Regenerate the cached home page every 15 min (data is also tag-busted by
// the admin panel on every mutation -- this is just the time-based floor).
// Short on purpose: getHeroSlides() now throws on a DB error instead of
// returning [], so a transient blip makes the regeneration fail -- and ISR
// keeps serving the last good page rather than caching an empty hero. A
// 15-min retry heals it quickly; a day-long one did not.
export const revalidate = 900;

export default async function Home() {
  // Sequential, not Promise.all: during a build these share one pooled DB
  // connection, and running them concurrently (each also fanning out
  // internally) exhausted the pgbouncer pool and timed out (P2024).
  const groupedSections = await getProductsGroupedByGroup();
  const heroSlides = await getHeroSlides();

  return (
    <>
      <HeroCarousel slides={heroSlides} />
      <CategoryRail />

      {groupedSections.map((section, i) => {
        const dark = i % 2 === 1;
        const key = section.name.trim().toLowerCase();
        const isCombo = key === "combo offers";
        const viewAllHref = isCombo ? "/combo" : "/shop";
        const viewAllLabel = isCombo ? "View all combo" : key === "best seller" ? "Shop all" : "View all";
        return (
          <section
            key={section.name}
            className={dark ? "bg-ink px-5 py-16 text-paper" : "mx-auto max-w-[1600px] px-5 pb-15 pt-10"}
          >
            <div className={dark ? "mx-auto max-w-[1600px]" : undefined}>
              <div
                data-reveal
                className={`mb-7.5 flex items-end justify-between gap-5 border-b-2 pb-4 ${
                  dark ? "border-paper/22" : "border-ink"
                }`}
              >
                <div>
                  <h2
                    className={`m-0 font-display font-extrabold uppercase tracking-[.01em] ${dark ? "text-paper" : ""}`}
                    style={{ fontSize: "clamp(28px,4vw,46px)", lineHeight: 1 }}
                  >
                    {section.name}
                  </h2>
                </div>
                <Link
                  href={viewAllHref}
                  prefetch={false}
                  className={`vs-pressable inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap border px-3.5 py-2 text-[11px] font-bold uppercase tracking-[.16em] transition-colors sm:px-4 sm:py-2.5 sm:text-[11.5px] ${
                    dark
                      ? "border-paper/70 text-paper hover:bg-paper hover:text-ink"
                      : "border-ink text-ink hover:bg-ink hover:text-paper"
                  }`}
                >
                  {viewAllLabel}
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </Link>
              </div>
              <div
                data-reveal-group
                className={dark ? "grid gap-3 sm:gap-5" : "product-grid grid grid-cols-2 sm:grid-cols-3"}
                style={dark ? { gridTemplateColumns: "repeat(auto-fill,minmax(240px,1fr))" } : undefined}
              >
                {section.products.map((p) => (
                  <ProductCard key={p.slot} product={p} dark={dark} />
                ))}
              </div>
            </div>
          </section>
        );
      })}

      <TrustRow />
    </>
  );
}
