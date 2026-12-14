import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/ProductCard";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { getCategories, getProductsByCategory } from "@/lib/products";

// Prerendered per category; tag-invalidated on admin edits. See page.tsx.
export const revalidate = 86400;

export async function generateStaticParams() {
  const categories = await getCategories();
  return categories.map((c) => ({ category: c.slot.replace(/^cat-/, "") }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  const categories = await getCategories();
  const match = categories.find((c) => c.slot === `cat-${category}`);
  if (!match) return {};

  return {
    title: match.name,
    description: `Shop ${match.name} at Stylee Land. Cash on delivery, nationwide in Bangladesh.`,
  };
}

export default async function CategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  const categories = await getCategories();
  const match = categories.find((c) => c.slot === `cat-${category}`);
  if (!match) notFound();

  const products = await getProductsByCategory(category);

  return (
    <section className="mx-auto max-w-[1600px] px-5 pb-15 pt-10">
      <Breadcrumbs items={[{ label: "Shop", href: "/shop" }, { label: match.name }]} />
      <div data-reveal className="mb-7.5 border-b-2 border-ink pb-4">
        <div className="mb-2 text-[11px] font-bold uppercase tracking-[.24em] text-accent">Category</div>
        <h1
          className="m-0 font-display font-extrabold uppercase tracking-[.01em]"
          style={{ fontSize: "clamp(28px,4vw,46px)", lineHeight: 1 }}
        >
          {match.name}
        </h1>
      </div>
      {products.length > 0 ? (
        <div data-reveal-group className="product-grid grid grid-cols-2 sm:grid-cols-3">
          {products.map((p) => (
            <ProductCard key={p.slot} product={p} />
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted">No products in this category yet.</p>
      )}
    </section>
  );
}
