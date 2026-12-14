"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Product } from "@/lib/products";
import { priceToNumber } from "@/lib/products";
import { ProductImage } from "@/components/ProductImage";

const tk = (n: number) => "৳" + n.toLocaleString("en-US");

const ORDER_KEY = "styleeland-lp-variant-order";

// Random order per visitor so no single colour always sits at the top and
// soaks up most orders. Shuffled after mount (server renders the DB order,
// avoiding a hydration mismatch) and remembered for the session so the list
// doesn't jump around when the customer switches between variants.
function useShuffledOrder(variants: Product[]): Product[] {
  const [order, setOrder] = useState<string[] | null>(null);
  const slotsKey = variants.map((v) => v.slot).sort().join(",");

  useEffect(() => {
    let saved: Record<string, string[]> = {};
    try {
      saved = JSON.parse(window.sessionStorage.getItem(ORDER_KEY) || "{}");
    } catch {
      // ignore
    }
    let slots = saved[slotsKey];
    if (!slots) {
      slots = slotsKey.split(",");
      for (let i = slots.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [slots[i], slots[j]] = [slots[j], slots[i]];
      }
      try {
        window.sessionStorage.setItem(ORDER_KEY, JSON.stringify({ ...saved, [slotsKey]: slots }));
      } catch {
        // ignore
      }
    }
    const id = requestAnimationFrame(() => setOrder(slots));
    return () => cancelAnimationFrame(id);
  }, [slotsKey]);

  if (!order) return variants;
  const rank = new Map(order.map((s, i) => [s, i]));
  return [...variants].sort((a, b) => (rank.get(a.slot) ?? 0) - (rank.get(b.slot) ?? 0));
}

/**
 * "প্রোডাক্ট সিলেক্ট করুন" -- radio list of the other products in the same
 * group. Picking one navigates to that product's landing page.
 */
export function LandingVariantPicker({
  current,
  variants,
}: {
  current: Product;
  variants: Product[];
}) {
  const router = useRouter();
  const ordered = useShuffledOrder(variants);

  return (
    <div className="mt-9">
      <h2 className="m-0 mb-3 font-display text-lg font-extrabold uppercase tracking-[.02em]">
        প্রোডাক্ট সিলেক্ট করুন
      </h2>
      <div className="flex flex-col gap-2.5">
        {ordered.map((v) => {
          const active = v.slot === current.slot;
          const price = priceToNumber(v.price);
          const was = priceToNumber(v.was);
          return (
            <button
              key={v.slot}
              type="button"
              onClick={() => {
                if (!active) router.push(`/lp/${v.slot}`);
              }}
              aria-pressed={active}
              className="flex items-center gap-3 border p-2.5 text-left transition-colors"
              style={{
                borderColor: active ? "#ff0000" : "#DDD9D1",
                background: active ? "#FCF3F2" : "#fff",
              }}
            >
              <div className="relative h-14 w-14 flex-none overflow-hidden border border-hairline bg-placeholder">
                <ProductImage src={v.image} alt={v.name} label="" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-bold text-ink">{v.name}</div>
                {v.cat && <div className="truncate text-[12px] text-muted">{v.cat}</div>}
                <div className="mt-0.5 flex items-baseline gap-2">
                  <span className="text-sm font-bold text-accent">{tk(price)}</span>
                  {was > price && <span className="text-[12px] text-muted-2 line-through">{tk(was)}</span>}
                </div>
              </div>
              <span
                className="flex h-5 w-5 flex-none items-center justify-center rounded-full border"
                style={{
                  borderColor: active ? "#ff0000" : "#DDD9D1",
                  background: active ? "#ff0000" : "#fff",
                }}
              >
                {active && (
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3">
                    <path d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
