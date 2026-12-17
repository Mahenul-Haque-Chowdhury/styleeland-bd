"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Product } from "@/lib/products";
import { ProductImage } from "./ProductImage";
import { useCartPicker } from "./CartPickerProvider";
import { useCart } from "./CartProvider";
import { useAnimatedOpen } from "@/lib/useAnimatedOpen";
import { priceToNumber, formatTk } from "@/lib/products";
import { ColorPicker, SizeChartButton } from "./ProductOptions";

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
  const colors = product.colors ?? [];
  const [color, setColor] = useState(colors.length === 1 ? colors[0] : "");

  const hasSizes = product.sizes.length > 0;
  const outOfStock = new Set(product.outOfStockSizes);
  const selectedIsOutOfStock = !!size && outOfStock.has(size);

  function handleAdd() {
    if (!size || (colors.length > 1 && !color)) {
      setSizeWarn(true);
      return;
    }
    if (selectedIsOutOfStock) return;
    addToCart(product, size, qty, color);
    setAdded(true);
  }

  return (
    <div
      className={`vs-backdrop fixed inset-0 z-90 flex items-end justify-center bg-ink/55 p-0 ${closing ? "vs-closing" : ""}`}
      onClick={closePicker}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`vs-modal-panel m-auto max-h-[92vh] w-full max-w-[460px] overflow-y-auto rounded-t-[28px] bg-white shadow-menu sm:rounded-[28px] ${closing ? "vs-closing" : ""}`}
      >
        <div className="sticky top-0 z-[1] flex items-center justify-between bg-white/95 p-[18px_22px] backdrop-blur">
          <span className="font-display text-[20px] text-ink">Add to cart</span>
          <button onClick={closePicker} className="vs-pressable flex h-9 w-9 items-center justify-center rounded-full bg-paper text-xl leading-none text-muted hover:text-ink" aria-label="Close">
            ×
          </button>
        </div>

        <div className="flex flex-col gap-5 p-[4px_22px_26px]">
          <div className="flex items-center gap-4 rounded-[20px] bg-paper p-3">
            <div className="relative h-23 w-18.5 flex-none overflow-hidden rounded-[14px] bg-white">
              <ProductImage src={product.image} alt={product.name} label="Item" />
            </div>
            <div className="flex min-w-0 flex-col gap-1.5">
              <span className="text-sm font-semibold leading-[1.35]">{product.name}</span>
              <div className="flex items-baseline gap-2">
                <span className="text-xl font-extrabold tabular-nums">{formatTk(priceToNumber(product.price))}</span>
                {priceToNumber(product.was) > priceToNumber(product.price) && (
                  <span className="text-[12.5px] text-muted-2 line-through">{formatTk(priceToNumber(product.was))}</span>
                )}
              </div>
            </div>
          </div>

          <ColorPicker colors={colors} value={color} onChange={setColor} warn={sizeWarn} />

          {hasSizes && (
            <div className="flex flex-col gap-2.25">
              <span className="flex items-baseline justify-between gap-3">
                <label className="text-[14px] font-semibold text-ink">Size</label>
                <SizeChartButton chart={product.sizeChart ?? ""} productName={product.name} />
              </span>
              <div
                className={`flex flex-wrap gap-2 rounded-[18px] p-1 ${!size && sizeWarn ? "ring-2 ring-accent ring-offset-2" : ""}`}
              >
                {product.sizes.map((s) => {
                  const disabled = outOfStock.has(s);
                  return (
                    <button
                      key={s}
                      onClick={() => !disabled && setSize(s)}
                      disabled={disabled}
                      title={disabled ? "Out of stock" : undefined}
                      aria-pressed={size === s}
                      className={`vs-pressable flex h-12 min-w-12 items-center justify-center rounded-full px-4 text-[14px] font-semibold transition-colors duration-150 disabled:cursor-not-allowed ${
                        disabled
                          ? "bg-placeholder text-muted-3 line-through"
                          : size === s
                            ? "bg-ink text-paper"
                            : "bg-paper text-ink ring-1 ring-hairline-2 hover:ring-ink"
                      }`}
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
            <label className="text-[14px] font-semibold text-ink">Quantity</label>
            <div className="flex h-12 items-center rounded-full bg-paper p-1 ring-1 ring-hairline-2">
              <button onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity" className="vs-pressable h-10 w-10 rounded-full text-[17px] text-ink hover:bg-white">
                −
              </button>
              <span className="flex flex-1 items-center justify-center text-[15px] font-bold tabular-nums">{qty}</span>
              <button onClick={() => setQty((q) => Math.min(10, q + 1))} aria-label="Increase quantity" className="vs-pressable h-10 w-10 rounded-full text-[17px] text-ink hover:bg-white">
                +
              </button>
            </div>
          </div>

          {added ? (
            <div className="flex flex-col gap-3">
              <p role="status" className="m-0 flex items-center justify-center gap-2 rounded-full bg-emerald-50 py-2.5 text-center text-sm font-semibold text-emerald-700">✓ Added to cart</p>
              <div className="flex gap-3">
                <button
                  onClick={closePicker}
                  className="vs-pressable flex-1 rounded-full bg-white p-3.5 text-[14px] font-semibold text-ink ring-1 ring-hairline-2 hover:ring-ink"
                >
                  Keep shopping
                </button>
                <button
                  onClick={() => {
                    closePicker();
                    router.push("/cart");
                  }}
                  className="vs-pressable flex flex-1 items-center justify-center rounded-full bg-ink p-3.5 text-[14px] font-semibold text-paper transition-colors hover:bg-accent"
                >
                  View cart
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={handleAdd}
              disabled={selectedIsOutOfStock}
              className="vs-pressable rounded-full bg-ink p-4 text-[15px] font-semibold text-paper shadow-card-hover transition-colors hover:bg-accent disabled:opacity-50"
            >
              Add to cart
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
