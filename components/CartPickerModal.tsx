"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Product } from "@/lib/products";
import { ProductImage } from "./ProductImage";
import { useCartPicker } from "./CartPickerProvider";
import { useCart } from "./CartProvider";
import { useAnimatedOpen } from "@/lib/useAnimatedOpen";
import { priceToNumber, formatTk } from "@/lib/products";

const NO_SIZE = "One Size";

// No size is preselected -- the customer must pick one explicitly.
function initialSize(product: Product): string | null {
  return product.sizes.length === 0 ? NO_SIZE : null;
}

export function CartPickerModal() {
  const { pickerProduct, closePicker } = useCartPicker();
  const { mounted, closing } = useAnimatedOpen(!!pickerProduct);

  if (!mounted || !pickerProduct) return null;
  // Keying on the product id gives every opened product a fresh set of
  // size/qty/added state via useState initializers -- no reset effect needed.
  return (
    <PickerBody key={pickerProduct.id} product={pickerProduct} closing={closing} closePicker={closePicker} />
  );
}

function PickerBody({
  product,
  closing,
  closePicker,
}: {
  product: Product;
  closing: boolean;
  closePicker: () => void;
}) {
  const { addToCart } = useCart();
  const router = useRouter();
  const [size, setSize] = useState<string | null>(() => initialSize(product));
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [sizeWarn, setSizeWarn] = useState(false);

  const hasSizes = product.sizes.length > 0;
  const outOfStock = new Set(product.outOfStockSizes);
  const selectedIsOutOfStock = !!size && outOfStock.has(size);

  function handleAdd() {
    if (!size) {
      setSizeWarn(true);
      return;
    }
    if (selectedIsOutOfStock) return;
    addToCart(product, size, qty);
    setAdded(true);
  }

  return (
    <div
      className={`vs-backdrop fixed inset-0 z-90 flex items-end justify-center bg-ink/55 p-0 ${closing ? "vs-closing" : ""}`}
      onClick={closePicker}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`vs-modal-panel m-auto max-h-[92vh] w-full max-w-[440px] overflow-y-auto bg-paper ${closing ? "vs-closing" : ""}`}
      >
        <div className="sticky top-0 flex items-center justify-between border-b border-hairline bg-paper p-[18px_22px]">
          <span className="text-[11.5px] font-bold uppercase tracking-[.2em]">Add to cart</span>
          <button onClick={closePicker} className="vs-pressable border-none bg-none text-xl leading-none text-muted" aria-label="Close">
            ×
          </button>
        </div>

        <div className="flex flex-col gap-4.5 p-[20px_22px_26px]">
          <div className="flex items-center gap-3.5">
            <div className="relative h-23 w-18.5 flex-none overflow-hidden bg-placeholder">
              <ProductImage src={product.image} alt={product.name} label="Item" />
            </div>
            <div className="flex min-w-0 flex-col gap-1.5">
              <span className="text-sm font-semibold leading-[1.35]">{product.name}</span>
              <div className="flex items-baseline gap-2">
                <span className="font-display text-xl font-extrabold">{formatTk(priceToNumber(product.price))}</span>
                <span className="text-[12.5px] text-accent line-through decoration-accent/60">
                  {formatTk(priceToNumber(product.was))}
                </span>
              </div>
            </div>
          </div>

          {hasSizes && (
            <div className="flex flex-col gap-2.25">
              <label className="text-sm font-extrabold uppercase tracking-[.14em] text-ink">Select size</label>
              <div
                className="flex flex-wrap gap-2.5 p-1"
                style={!size && sizeWarn ? { outline: "2px solid #ff0000", outlineOffset: 2 } : undefined}
              >
                {product.sizes.map((s) => {
                  const disabled = outOfStock.has(s);
                  return (
                    <button
                      key={s}
                      onClick={() => !disabled && setSize(s)}
                      disabled={disabled}
                      title={disabled ? "Out of stock" : undefined}
                      className="vs-pressable min-w-13 p-[12px_12px] text-base font-extrabold transition-colors duration-150 disabled:cursor-not-allowed"
                      style={{
                        border: `2px solid ${disabled ? "#EEEBE4" : size === s ? "#2e1a47" : "#DDD9D1"}`,
                        background: disabled ? "#F5F3EE" : size === s ? "#2e1a47" : "#fff",
                        color: disabled ? "#B8B3A8" : size === s ? "#f7f5fa" : "#2e1a47",
                        textDecoration: disabled ? "line-through" : undefined,
                      }}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
              {!size && sizeWarn && <span className="text-xs font-bold text-accent">সাইজ সিলেক্ট করুন</span>}
              {selectedIsOutOfStock && <span className="text-xs text-accent">This size is currently out of stock.</span>}
            </div>
          )}

          <div className="flex flex-col gap-2.25">
            <label className="text-[10.5px] font-bold uppercase tracking-[.18em] text-muted">Quantity</label>
            <div className="flex border border-hairline-2 bg-white">
              <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="vs-pressable w-10.5 border-none bg-none text-[17px] text-ink">
                −
              </button>
              <span className="flex flex-1 items-center justify-center text-sm font-bold">{qty}</span>
              <button onClick={() => setQty((q) => Math.min(10, q + 1))} className="vs-pressable w-10.5 border-none bg-none text-[17px] text-ink">
                +
              </button>
            </div>
          </div>

          {added ? (
            <div className="flex flex-col gap-3">
              <p className="m-0 text-center text-sm font-semibold text-accent">Added to cart</p>
              <div className="flex gap-3">
                <button
                  onClick={closePicker}
                  className="vs-pressable flex-1 border border-hairline-2 p-3.5 text-[11.5px] font-bold uppercase tracking-[.18em] text-ink"
                >
                  Keep shopping
                </button>
                <button
                  onClick={() => {
                    closePicker();
                    router.push("/cart");
                  }}
                  className="vs-pressable flex flex-1 items-center justify-center bg-ink p-3.5 text-[11.5px] font-bold uppercase tracking-[.18em] text-paper transition-colors hover:bg-accent"
                >
                  View cart
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={handleAdd}
              disabled={selectedIsOutOfStock}
              className="vs-pressable bg-ink p-4.25 text-xs font-bold uppercase tracking-[.2em] text-paper transition-colors hover:bg-accent disabled:opacity-50"
            >
              Add to cart
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
