"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ProductCard } from "@/components/ProductCard";
import type { Product } from "@/lib/products";
import { PageHeader } from "@/components/PageHeader";

function SearchResults() {
  const searchParams = useSearchParams();
  const q = searchParams.get("q")?.trim() ?? "";
  const [result, setResult] = useState<{ query: string; products: Product[] } | null>(null);

  useEffect(() => {
    if (q.length < 2) return;

    const controller = new AbortController();
    fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: controller.signal })
      .then((res) => res.json())
      .then((data) => setResult({ query: q, products: data.products ?? [] }))
      .catch(() => {});
    return () => controller.abort();
  }, [q]);

  const loading = q.length >= 2 && result?.query !== q;
  const results = result?.query === q ? result.products : [];

  return (
    <section className="mx-auto max-w-[1400px] px-4 pb-16 pt-6 sm:px-5 sm:pt-8">
      <PageHeader
        eyebrow="Search results"
        title={q ? `“${q}”` : "Search"}
        sub={q.length >= 2 && !loading ? `${results.length} ${results.length === 1 ? "match" : "matches"}` : undefined}
      />

      {q.length < 2 && <p className="text-sm text-muted-2">Type at least 2 characters to search.</p>}

      {q.length >= 2 && loading && <p className="text-sm text-muted-2">Searching…</p>}

      {q.length >= 2 && !loading && results.length === 0 && (
        <p className="text-sm text-muted-2">No products found for &quot;{q}&quot;.</p>
      )}

      <div className="product-grid grid grid-cols-2 sm:grid-cols-3">
        {results.map((p) => (
          <ProductCard key={p.slot} product={p} />
        ))}
      </div>
    </section>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={null}>
      <SearchResults />
    </Suspense>
  );
}
