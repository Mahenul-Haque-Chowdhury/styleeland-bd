"use client";

import { createContext, useContext, useMemo, ReactNode } from "react";
import type { CartLine } from "./CartProvider";
import { fbCookies } from "@/lib/metaPixel";

export type CheckoutDetails = {
  name: string;
  phone: string;
  addr: string;
  deliveryFee?: number;
  note?: string;
  checkoutDraftId?: string;
};
type OrderContextValue = { placeOrder: (lines: CartLine[], details: CheckoutDetails) => Promise<string[]> };
const OrderContext = createContext<OrderContextValue | null>(null);

export function OrderProvider({ children }: { children: ReactNode }) {
  const value = useMemo<OrderContextValue>(() => ({
    placeOrder: async (lines, details) => {
      const { fbp, fbc } = fbCookies();
      const res = await fetch("/api/orders", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...details,
          items: lines.map((line) => ({ productSlot: line.product.slot, size: line.size, color: line.color ?? "", qty: line.qty, quotedPrice: line.product.price })),
          fbp, fbc, fbEventSourceUrl: typeof window !== "undefined" ? window.location.href : undefined,
          isCheckoutPrimary: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to place order");
      return data.refs as string[];
    },
  }), []);
  return <OrderContext.Provider value={value}>{children}</OrderContext.Provider>;
}

export function useOrder() {
  const ctx = useContext(OrderContext);
  if (!ctx) throw new Error("useOrder must be used within OrderProvider");
  return ctx;
}
