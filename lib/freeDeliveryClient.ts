"use client";

import { useEffect, useState } from "react";
import type { Product } from "@/lib/products";

/**
 * Client-side check for whether a set of products all ship free. Fetches the
 * free-delivery slot list once from /api/free-delivery. Mirrors the server-side
 * `productHasFreeDelivery`: the flag lives on the product itself.
 *
 * The slot list (rather than the products' own `freeDelivery` field) is the
 * source of truth here because the cart persists product snapshots in
 * localStorage -- a stale snapshot could carry an out-of-date flag.
 */
export function useFreeDelivery(products: Product[]): { loading: boolean; allFree: boolean } {
  const [slots, setSlots] = useState<string[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/free-delivery")
      .then((r) => r.json())
      .then((f: { slots?: string[] }) => {
        if (!cancelled) setSlots(f.slots ?? []);
      })
      .catch(() => {
        if (!cancelled) setSlots([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!slots) return { loading: true, allFree: false };

  const free = new Set(slots);
  return { loading: false, allFree: products.length > 0 && products.every((p) => free.has(p.slot)) };
}
