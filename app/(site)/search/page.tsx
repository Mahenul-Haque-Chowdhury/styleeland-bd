"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ProductCard } from "@/components/ProductCard";
import type { Product } from "@/lib/products";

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
    <section className="mx-auto max-w-[1600px] px-5 pb-15 pt-10">
      <div className="mb-7.5 border-b-2 border-ink pb-4">
        <div className="mb-2 text-[11px] font-bold uppercase tracking-[.24em] text-accent">Search results</div>
        <h1
          className="m-0 font-display font-extrabold uppercase tracking-[.01em]"
          style={{ fontSize: "clamp(28px,4vw,46px)", lineHeight: 1 }}
        >
          {q ? `"${q}"` : "Search"}
        </h1>
      </div>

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
