"use client";

import { createContext, useContext, useState, ReactNode } from "react";
import type { Product } from "@/lib/products";

type CartPickerContextValue = {
  pickerProduct: Product | null;
  openPicker: (p: Product) => void;
  closePicker: () => void;
};

const CartPickerContext = createContext<CartPickerContextValue | null>(null);

export function CartPickerProvider({ children }: { children: ReactNode }) {
  const [pickerProduct, setPickerProduct] = useState<Product | null>(null);

  return (
    <CartPickerContext.Provider
      value={{
        pickerProduct,
        openPicker: (p) => setPickerProduct(p),
        closePicker: () => setPickerProduct(null),
      }}
    >
      {children}
    </CartPickerContext.Provider>
  );
}

export function useCartPicker() {
  const ctx = useContext(CartPickerContext);
  if (!ctx) throw new Error("useCartPicker must be used within CartPickerProvider");
  return ctx;
}
