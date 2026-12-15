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
        const key = section.name.trim().toLowerCase();
        const isCombo = key === "combo offers";
        const viewAllHref = isCombo ? "/combo" : "/shop";
        const viewAllLabel = isCombo ? "All combos" : key === "best seller" ? "Shop all" : "View all";
        return (
          <section key={section.name} className="mx-auto max-w-[1600px] px-5 pb-6 pt-16">
            <div data-reveal className="mb-8 flex items-end justify-between gap-5">
              <div>
                <div className="eyebrow mb-2">{String(i + 1).padStart(2, "0")} / Collection</div>
                <h2 className="m-0 font-display text-ink" style={{ fontSize: "clamp(30px,3.6vw,48px)", lineHeight: 1 }}>
                  {section.name}
                </h2>
              </div>
              <Link
                href={viewAllHref}
                prefetch={false}
                className="group inline-flex shrink-0 items-center gap-2 whitespace-nowrap text-[13px] font-semibold text-ink"
              >
                <span className="vs-underline">{viewAllLabel}</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-full ring-1 ring-hairline-2 transition-colors group-hover:bg-ink group-hover:text-paper group-hover:ring-ink">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </span>
              </Link>
            </div>
            <div data-reveal-group className="product-grid grid grid-cols-2 sm:grid-cols-3">
              {section.products.map((p) => (
                <ProductCard key={p.slot} product={p} />
              ))}
            </div>
          </section>
        );
      })}

      <TrustRow />
    </>
  );
}
