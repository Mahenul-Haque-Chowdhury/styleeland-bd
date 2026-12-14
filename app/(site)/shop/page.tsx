import type { Metadata } from "next";
import { ProductCard } from "@/components/ProductCard";
import { getAllProducts } from "@/lib/products";

// See app/(site)/page.tsx -- prerendered, tag-invalidated on admin edits.
export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Shop All",
  description: "Browse all menswear at Stylee Land: tees, polos, joggers, denim and more. Cash on delivery, nationwide in Bangladesh.",
};

export default async function ShopPage() {
  const all = await getAllProducts();

  return (
    <section className="mx-auto max-w-[1600px] px-5 pb-15 pt-10">
      <div data-reveal className="mb-7.5 border-b-2 border-ink pb-4">
        <div className="mb-2 text-[11px] font-bold uppercase tracking-[.24em] text-accent">All products</div>
        <h1
          className="m-0 font-display font-extrabold uppercase tracking-[.01em]"
          style={{ fontSize: "clamp(28px,4vw,46px)", lineHeight: 1 }}
        >
          Shop
        </h1>
      </div>
      <div data-reveal-group className="product-grid grid grid-cols-2 sm:grid-cols-3">
        {all.map((p) => (
          <ProductCard key={p.slot} product={p} />
        ))}
      </div>
    </section>
  );
}
