"use client";

import type { Product } from "@/lib/products";
import { priceToNumber, formatTk } from "@/lib/products";
import { ProductImage } from "./ProductImage";
import { useCartPicker } from "./CartPickerProvider";

export function ProductCard({ product }: { product: Product }) {
  const { openPicker } = useCartPicker();
  const href = `/product/${product.slot}`;
  const price = priceToNumber(product.price);
  // Only show an old price and a saving when the old price is actually higher.
  const saving = priceToNumber(product.was) - price;
  const onSale = saving > 0;
  const tag = product.freeDelivery
    ? { text: "Free delivery", look: "bg-save text-white" }
    : product.group === "Best Seller"
      ? { text: "Best seller", look: "bg-white text-ink" }
      : null;

  return (
    <div className="group flex flex-col overflow-hidden rounded-md border border-card-line bg-white transition-shadow duration-200 hover:shadow-[0_6px_22px_rgba(22,24,29,.1)]">
      <a href={href} className="relative block aspect-square overflow-hidden bg-placeholder">
        <span className="absolute inset-0 transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.03]">
          <ProductImage src={product.image} alt={product.name} label="Product photo" fit="cover" />
        </span>
        {product.off && (
          <span className="pointer-events-none absolute left-2 top-2 rounded-sm bg-sale px-2 py-1 text-[12px] font-bold leading-none text-white">
            {product.off}
          </span>
        )}
        {tag && (
          <span className={`pointer-events-none absolute bottom-2 left-2 rounded-sm px-2 py-1 text-[11px] font-bold leading-none ${tag.look}`}>{tag.text}</span>
        )}
      </a>

      <div className="flex flex-1 flex-col p-2.5 sm:p-3">
        <a href={href}>
          <h3 className="m-0 line-clamp-2 min-h-[2.7em] text-[13.5px] font-medium leading-[1.35] text-ink sm:text-[14.5px]">{product.name}</h3>
        </a>
        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <div className="min-w-0">
            {onSale && <div className="text-[12px] font-bold text-save">Save {formatTk(saving)}</div>}
            <div className="flex flex-wrap items-baseline gap-x-1.5">
              <span className="text-[16px] font-extrabold tabular-nums text-ink sm:text-[18px]">{formatTk(price)}</span>
              {onSale && <span className="text-[12px] tabular-nums text-muted-2 line-through">{formatTk(priceToNumber(product.was))}</span>}
            </div>
          </div>
          <button
            onClick={() => openPicker(product)}
            aria-label={`Add ${product.name} to bag`}
            className="vs-pressable flex h-11 w-11 flex-none items-center justify-center rounded bg-ink text-white hover:bg-ink-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <path d="M5 8h14l-1.2 12H6.2L5 8ZM9 8V6.5a3 3 0 0 1 6 0V8M12 11.5v5M9.5 14h5" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
