"use client";

import { createContext, useContext, useEffect, useMemo, useState, ReactNode } from "react";
import type { Product } from "@/lib/products";
import { priceToNumber, formatTk } from "@/lib/products";
import { mpTrackDedup } from "@/lib/metaPixel";

export type CartLine = {
  key: string;
  product: Product;
  size: string;
  /** Chosen colour, "" when the product has no colour options. */
  color: string;
  qty: number;
};

type CartContextValue = {
  lines: CartLine[];
  count: number;
  subtotal: string;
  addToCart: (product: Product, size: string, qty?: number, color?: string) => void;
  removeLine: (key: string) => void;
  setQty: (key: string, qty: number) => void;
  clearCart: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

const STORAGE_KEY = "styleeland-cart";

function loadStoredLines(): CartLine[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    // Lines saved before colours existed have no `color`: default it.
    return Array.isArray(parsed) ? parsed.map((l: CartLine) => ({ ...l, color: l.color ?? "" })) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  // Lazy-init from localStorage. This runs only on the client (React never
  // calls the initializer during SSR), so the server always renders an
  // empty cart -- components displaying cart state should mark the parts
  // that can legitimately differ after hydration (e.g. the cart count
  // badge) with suppressHydrationWarning.
  const [lines, setLines] = useState<CartLine[]>(loadStoredLines);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // storage unavailable (private mode, quota, etc.) -- cart still works in-memory for this session
    }
  }, [lines]);

  const value = useMemo<CartContextValue>(() => {
    const subtotalNum = lines.reduce((sum, l) => sum + priceToNumber(l.product.price) * l.qty, 0);

    return {
      lines,
      count: lines.reduce((n, l) => n + l.qty, 0),
      subtotal: formatTk(subtotalNum),
      addToCart: (product, size, qty = 1, color = "") => {
        const key = `${product.slot}-${size}-${color}`;
        setLines((prev) => {
          const existing = prev.find((l) => l.key === key);
          if (existing) {
            return prev.map((l) => (l.key === key ? { ...l, qty: l.qty + qty } : l));
          }
          return [...prev, { key, product, size, color, qty }];
        });
        mpTrackDedup("AddToCart", {
          content_ids: [product.slot],
          content_name: product.name,
          content_type: "product",
          value: Math.round(priceToNumber(product.price) * qty),
          currency: "BDT",
        });
      },
      removeLine: (key) => setLines((prev) => prev.filter((l) => l.key !== key)),
      setQty: (key, qty) =>
        setLines((prev) => prev.map((l) => (l.key === key ? { ...l, qty: Math.max(1, Math.min(10, qty)) } : l))),
      clearCart: () => setLines([]),
    };
  }, [lines]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
