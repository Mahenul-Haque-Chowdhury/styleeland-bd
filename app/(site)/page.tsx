import Link from "next/link";
import { HomeHero } from "@/components/home/HomeHero";
import { Departments } from "@/components/home/Departments";
import { BrandStory } from "@/components/home/BrandStory";
import { Reviews } from "@/components/home/Reviews";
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

  const featured = groupedSections.flatMap((s) => s.products);

  return (
    <>
      <HomeHero slides={heroSlides} featured={featured} />

      {/* Promise strip */}
      <div className="mx-auto max-w-[1600px] px-3 pt-3 sm:px-5 sm:pt-4">
        <ul className="no-scrollbar m-0 flex list-none gap-2 overflow-x-auto rounded-full bg-white p-1.5 ring-1 ring-card-line">
          {["Cash on delivery", "Ships within 12 hours", "Nationwide delivery", "Easy size exchange", "Hand-checked quality"].map((t) => (
            <li key={t} className="flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-[13px] font-medium text-ink">
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-accent" />
              {t}
            </li>
          ))}
        </ul>
      </div>

      <Departments />

      {groupedSections.map((section, i) => {
        const key = section.name.trim().toLowerCase();
        const isCombo = key === "combo offers";
        const viewAllHref = isCombo ? "/combo" : "/shop";
        const viewAllLabel = isCombo ? "All combos" : key === "best seller" ? "Shop all" : "View all";
        // Alternate sections sit on a white panel so a long home page has rhythm.
        const panel = i % 2 === 1;
        return (
          <section key={section.name} className="mx-auto max-w-[1600px] px-3 pt-16 sm:px-5 sm:pt-20">
            <div className={panel ? "rounded-[32px] bg-white px-3 py-8 ring-1 ring-card-line sm:px-8 sm:py-12" : "px-1 sm:px-0"}>
              <div data-reveal className="mb-8 flex items-end justify-between gap-5 px-1">
                <div>
                  <div className="eyebrow mb-2">{String(i + 1).padStart(2, "0")} · Collection</div>
                  <h2 className="m-0 font-display text-ink" style={{ fontSize: "clamp(30px,3.6vw,52px)", lineHeight: 1 }}>
                    {section.name}
                  </h2>
                </div>
                <Link
                  href={viewAllHref}
                  prefetch={false}
                  className="group inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-paper py-1.5 pl-4 pr-1.5 text-[13px] font-semibold text-ink ring-1 ring-hairline-2 transition-colors hover:bg-ink hover:text-paper hover:ring-ink"
                >
                  {viewAllLabel}
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-paper transition-colors group-hover:bg-accent">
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
            </div>
          </section>
        );
      })}

      <Reviews />
      <BrandStory />
      <TrustRow />
    </>
  );
}
