import { HomeHero } from "@/components/home/HomeHero";
import { HeroSlider } from "@/components/home/HeroSlider";
import { HeroBanner } from "@/components/home/HeroBanner";
import { ShopByCategory } from "@/components/home/ShopByCategory";
import { ProductSection } from "@/components/home/ProductSection";
import { BrandStory } from "@/components/home/BrandStory";
import { Reviews } from "@/components/home/Reviews";
import { CategoryPills } from "@/components/home/CategoryPills";
import { TrustRow } from "@/components/TrustRow";
import { getAllProducts, getGroups, getHeroSlides, getLeadCategoryNames } from "@/lib/products";

// Regenerate the cached home page every 15 min (data is also tag-busted by
// the admin panel on every mutation -- this is just the time-based floor).
// Short on purpose: getHeroSlides() throws on a DB error instead of
// returning [], so a transient blip makes the regeneration fail -- and ISR
// keeps serving the last good page rather than caching a broken one. A
// 15-min retry heals it quickly; a day-long one did not.
export const revalidate = 900;

// These two groups order products inside the main sections (and badge the
// cards). Every other admin group, like Combo Offers, gets its own section.
const MERGED_GROUPS = /^(best sellers?|new arrivals?)$/i;

export default async function Home() {
  // Sequential, not Promise.all: during a build these share one pooled DB
  // connection, and running them concurrently exhausted the pool (P2024).
  const products = await getAllProducts();
  const lead = await getLeadCategoryNames();
  const ownGroups = (await getGroups()).filter((g) => !MERGED_GROUPS.test(g));
  const banners = await getHeroSlides();

  const women = products.filter((p) => lead.has(p.cat));
  const rest = products.filter((p) => !lead.has(p.cat) && !(p.group && ownGroups.includes(p.group)));

  return (
    <>
      {/* The first admin banner opens the page, then the women's slide, then any other banners. */}
      <HeroSlider>
        {banners[0] && <HeroBanner slide={banners[0]} priority />}
        <HomeHero products={women} priority={banners.length === 0} />
        {banners.slice(1).map((b) => (
          <HeroBanner key={b.id} slide={b} />
        ))}
      </HeroSlider>
      <CategoryPills />

      <ProductSection
        title="Women's collection"
        sub="Everyday pieces picked for fabric, fit and finish."
        href="/shop/women"
        more="Shop all women"
        products={women}
      >
        <ShopByCategory products={women} />
      </ProductSection>

      <ProductSection title="Men, home & everyday" href="/shop" more="Shop all" products={rest} />

      {ownGroups.map((name) => {
        const isCombo = /^combo/i.test(name);
        return (
          <ProductSection
            key={name}
            title={name}
            sub={isCombo ? "Buy the set and pay less than buying each one." : undefined}
            href={isCombo ? "/combo" : "/shop"}
            more={isCombo ? "See all combos" : "Shop all"}
            products={products.filter((p) => p.group === name)}
          />
        );
      })}

      <Reviews />
      <BrandStory />
      <TrustRow />
    </>
  );
}
