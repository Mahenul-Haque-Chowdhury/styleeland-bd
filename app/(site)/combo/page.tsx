import type { Metadata } from "next";
import { ProductCard } from "@/components/ProductCard";
import { getProductsByGroup } from "@/lib/products";

// See app/(site)/page.tsx -- prerendered, tag-invalidated on admin edits.
export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Combo Offers",
  description: "Bundle up and save with Stylee Land combo offers, cash on delivery, nationwide in Bangladesh.",
};

export default async function ComboPage() {
  const combos = await getProductsByGroup("Combo Offers");

  return (
    <section className="bg-ink px-5 py-16 text-paper">
      <div className="mx-auto max-w-[1600px]">
        <div data-reveal className="mb-7.5 flex items-end justify-between gap-5 border-b border-paper/22 pb-4">
          <div>
            <div className="mb-2 text-[11px] font-bold uppercase tracking-[.24em] text-accent-tint">Seasonal collection</div>
            <h1
              className="m-0 font-display font-extrabold uppercase text-paper"
              style={{ fontSize: "clamp(28px,4vw,46px)", lineHeight: 1 }}
            >
              Winter combo edit
            </h1>
          </div>
          <span className="whitespace-nowrap text-xs text-paper/60">Bundle &amp; save up to 55%</span>
        </div>
        <div data-reveal-group className="grid gap-3 sm:gap-5" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(240px,1fr))" }}>
          {combos.map((p) => (
            <ProductCard key={p.slot} product={p} dark />
          ))}
        </div>
      </div>
    </section>
  );
}
