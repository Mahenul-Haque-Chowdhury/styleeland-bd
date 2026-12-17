import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/ProductCard";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { PageHeader, CategoryChips, EmptyState } from "@/components/PageHeader";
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
    description: `Shop ${match.name} at Stylee Land BD. Cash on delivery, nationwide in Bangladesh.`,
  };
}

export default async function CategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  const categories = await getCategories();
  const match = categories.find((c) => c.slot === `cat-${category}`);
  if (!match) notFound();

  // A department (Men, Women...) shows its own products plus every
  // subcategory's, and its chips list the subcategories.
  const children = categories.filter((c) => c.parent === match.name);
  const lists = await Promise.all([
    getProductsByCategory(category),
    ...children.map((c) => getProductsByCategory(c.slot.replace(/^cat-/, ""))),
  ]);
  const seen = new Set<string>();
  const products = lists.flat().filter((p) => (seen.has(p.slot) ? false : (seen.add(p.slot), true)));
  const siblings = children.length > 0
    ? [match, ...children]
    : match.parent ? categories.filter((c) => c.parent === match.parent) : [];
  const href = (slot: string) => `/shop/${slot.replace(/^cat-/, "")}`;

  return (
    <section className="mx-auto max-w-[1600px] px-4 pb-16 pt-6 sm:px-5 sm:pt-8">
      <Breadcrumbs
        items={[
          { label: "Shop", href: "/shop" },
          ...(match.parent ? [{ label: match.parent }] : []),
          { label: match.name },
        ]}
      />
      <PageHeader
        eyebrow={match.parent ?? "Category"}
        title={match.name}
        sub={`${products.length} ${products.length === 1 ? "piece" : "pieces"} · Cash on delivery nationwide`}
      >
        {siblings.length > 1 && (
          <CategoryChips
            active={href(match.slot)}
            items={siblings.map((c) => ({ href: href(c.slot), label: c === match && children.length > 0 ? `All ${c.name}` : c.name }))}
          />
        )}
      </PageHeader>
      {products.length > 0 ? (
        <div data-reveal-group className="product-grid grid grid-cols-2 sm:grid-cols-3">
          {products.map((p) => (
            <ProductCard key={p.slot} product={p} />
          ))}
        </div>
      ) : (
        <EmptyState text="No products in this category yet. Browse the full shop instead." />
      )}
    </section>
  );
}
