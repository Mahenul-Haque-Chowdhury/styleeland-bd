import type { Metadata } from "next";
import { ProductCard } from "@/components/ProductCard";
import { getProductsByGroup } from "@/lib/products";
import { PageHeader } from "@/components/PageHeader";

// See app/(site)/page.tsx -- prerendered, tag-invalidated on admin edits.
export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Combo Offers",
  description: "Bundle up and save with Stylee Land combo offers, cash on delivery, nationwide in Bangladesh.",
};

export default async function ComboPage() {
  const combos = await getProductsByGroup("Combo Offers");

  return (
    <section className="mx-auto max-w-[1600px] px-4 pb-16 pt-6 sm:px-5 sm:pt-8">
      <PageHeader eyebrow="Bundle & save" title="Combo offers" sub="Pieces that go together, priced together. Buy the set and pay less than buying each one." />
      <div data-reveal-group className="product-grid grid grid-cols-2 sm:grid-cols-3">
        {combos.map((p) => (
          <ProductCard key={p.slot} product={p} />
        ))}
      </div>
    </section>
  );
}
