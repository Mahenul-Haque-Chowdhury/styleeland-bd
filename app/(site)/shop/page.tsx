import type { Metadata } from "next";
import { ProductCard } from "@/components/ProductCard";
import { PageHeader, CategoryChips, EmptyState } from "@/components/PageHeader";
import { getAllProducts, slugify } from "@/lib/products";

// See app/(site)/page.tsx -- prerendered, tag-invalidated on admin edits.
export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Shop All",
  description: "Browse everything at Stylee Land BD. Cash on delivery, nationwide in Bangladesh.",
};

export default async function ShopPage() {
  const all = await getAllProducts();
  const cats = Array.from(new Set(all.map((p) => p.cat).filter(Boolean)));

  return (
    <section className="mx-auto max-w-[1400px] px-4 pb-16 pt-6 sm:px-5 sm:pt-8">
      <PageHeader
        eyebrow="The full collection"
        title="Shop everything"
        sub={`${all.length} pieces, checked one by one. Cash on delivery anywhere in Bangladesh.`}
      >
        {cats.length > 1 && (
          <CategoryChips
            active="/shop"
            items={[{ href: "/shop", label: "All" }, ...cats.map((c) => ({ href: `/shop/${slugify(c)}`, label: c }))]}
          />
        )}
      </PageHeader>
      {all.length > 0 ? (
        <div data-reveal-group className="product-grid grid grid-cols-2 sm:grid-cols-3">
          {all.map((p) => (
            <ProductCard key={p.slot} product={p} />
          ))}
        </div>
      ) : (
        <EmptyState />
      )}
    </section>
  );
}
