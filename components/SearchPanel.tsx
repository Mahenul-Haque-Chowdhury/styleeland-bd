"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import type { Product } from "@/lib/products";
import { ImagePlaceholder } from "./ImagePlaceholder";
import { thumbUrl } from "@/lib/heroImage";

export function SearchPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) requestAnimationFrame(() => inputRef.current?.focus());
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    function handleClickOutside(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) onClose();
    }
    document.addEventListener("keydown", handleKey);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open, onClose]);

  const trimmedQuery = query.trim();

  useEffect(() => {
    if (trimmedQuery.length < 2) return;
    const controller = new AbortController();
    // All state changes happen inside async callbacks (the debounce tick and
    // the fetch resolution), never synchronously in the effect body.
    const t = setTimeout(() => {
      setLoading(true);
      fetch(`/api/search?q=${encodeURIComponent(trimmedQuery)}`, { signal: controller.signal })
        .then((res) => res.json())
        .then((data) => setResults(data.products ?? []))
        .catch(() => {})
        .finally(() => setLoading(false));
    }, 250);
    return () => {
      clearTimeout(t);
      controller.abort();
    };
  }, [trimmedQuery]);

  const showResults = trimmedQuery.length >= 2;
  const displayedResults = showResults ? results : [];

  function close() {
    setQuery("");
    setResults([]);
    onClose();
  }

  function goToProduct(slot: string) {
    close();
    router.push(`/product/${slot}`);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (trimmedQuery.length < 2) return;
    const q = trimmedQuery;
    close();
    router.push(`/search?q=${encodeURIComponent(q)}`);
  }

  if (!open) return null;

  return (
    <div className="vs-fade-in absolute inset-x-0 top-full z-50 border-b border-white/10 bg-ink shadow-menu">
      <div ref={panelRef} className="mx-auto max-w-[1600px] px-5 py-4">
        <form onSubmit={handleSubmit} className="flex items-center gap-3">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f4f6f9" strokeWidth="1.7" className="flex-none opacity-60">
            <circle cx="11" cy="11" r="7" />
            <path d="M16.5 16.5 21 21" />
          </svg>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search for products…"
            className="min-w-0 flex-1 border-none bg-transparent p-0 text-sm text-paper outline-none placeholder:text-paper/50"
          />
          <button
            type="button"
            onClick={close}
            aria-label="Close search"
            className="vs-pressable flex-none border-none bg-none text-xl leading-none text-paper/50"
          >
            ×
          </button>
        </form>

        {showResults && (
          <div className="mt-4 max-h-[60vh] overflow-y-auto border-t border-white/10 pt-4">
            {loading ? (
              <div className="flex flex-col gap-1">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="flex items-center gap-3 p-2">
                    <div className="vs-skeleton h-12 w-10 flex-none text-paper" />
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="vs-skeleton h-3.5 w-3/4 text-paper" />
                      <div className="vs-skeleton h-3 w-1/3 text-paper" />
                    </div>
                    <div className="vs-skeleton h-3.5 w-12 flex-none text-paper" />
                  </div>
                ))}
              </div>
            ) : displayedResults.length === 0 ? (
              <p className="vs-fade-in m-0 py-4 text-center text-sm text-paper/50">No products found for &quot;{trimmedQuery}&quot;.</p>
            ) : (
              <div className="vs-fade-in flex flex-col gap-1">
                {displayedResults.slice(0, 6).map((p) => (
                  <button
                    key={p.slot}
                    onClick={() => goToProduct(p.slot)}
                    className="flex items-center gap-3 border-none bg-none p-2 text-left transition-colors hover:bg-white/5"
                  >
                    <div className="relative h-12 w-10 flex-none overflow-hidden bg-white/5">
                      {p.image ? (
                        <Image src={thumbUrl(p.image)} alt={p.name} fill sizes="40px" className="object-cover" />
                      ) : (
                        <ImagePlaceholder label="Item" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-paper">{p.name}</div>
                      <div className="text-xs text-paper/50">{p.cat}</div>
                    </div>
                    <div className="flex-none text-sm font-bold text-paper">{p.price}</div>
                  </button>
                ))}
                {displayedResults.length > 6 && (
                  <button
                    onClick={handleSubmit}
                    className="vs-pressable mt-1 border-none bg-none p-2 text-center text-xs font-bold uppercase tracking-[.1em] text-accent-tint"
                  >
                    View all {displayedResults.length} results
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
