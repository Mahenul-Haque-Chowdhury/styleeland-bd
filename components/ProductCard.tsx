"use client";

import type { Product } from "@/lib/products";
import { priceToNumber, formatTk } from "@/lib/products";
import { ProductImage } from "./ProductImage";
import { useCartPicker } from "./CartPickerProvider";

export function ProductCard({ product, dark = false }: { product: Product; dark?: boolean }) {
  const { openPicker } = useCartPicker();
  const href = `/product/${product.slot}`;
  const price = formatTk(priceToNumber(product.price));
  // Only show a struck-through old price when it's actually higher.
  const was = priceToNumber(product.was) > priceToNumber(product.price) ? formatTk(priceToNumber(product.was)) : null;

  const sub = dark ? "text-paper/55" : "text-muted-2";
  const main = dark ? "text-paper" : "text-ink";

  return (
    <div className="group flex flex-col">
      <div className="relative overflow-hidden rounded-[20px] bg-white ring-1 ring-card-line transition-shadow duration-300 group-hover:shadow-card-hover">
        <a href={href} className="relative block aspect-[4/5]">
          <div className="absolute inset-0 transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.04]">
            <ProductImage
              src={product.image}
              alt={product.name}
              label={dark ? "Combo photo" : "Product photo"}
              fit="contain"
            />
          </div>
        </a>
        {product.off && (
          <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-paper/90 px-2.5 py-1 text-[10.5px] font-semibold tracking-[.04em] text-accent backdrop-blur-sm">
            {product.off}
          </span>
        )}
        {/* Quick add: slides up over the photo on desktop hover; always visible on touch. */}
        <button
          onClick={() => openPicker(product)}
          aria-label={`Add ${product.name} to cart`}
          className="vs-pressable absolute bottom-3 right-3 flex h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-[12px] font-semibold text-paper shadow-lg transition-[transform,opacity,background-color] duration-300 hover:bg-accent sm:translate-y-3 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100 sm:focus-visible:translate-y-0 sm:focus-visible:opacity-100"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
            <path d="M12 5v14M5 12h14" />
          </svg>
          <span className="hidden sm:inline">Add</span>
        </button>
      </div>

      <div className="flex flex-col gap-1 px-1 pt-3.5">
        <div className={`text-[11px] font-medium tracking-[.06em] ${sub}`}>{product.cat}</div>
        <a href={href} className="no-underline">
          <h3 className={`m-0 line-clamp-2 text-[14px] font-medium leading-[1.35] sm:text-[15px] ${main}`}>
            {product.name}
          </h3>
        </a>
        <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
          <span className={`text-[15px] font-bold tabular-nums sm:text-[16px] ${main}`}>{price}</span>
          {was && <span className={`text-[12.5px] line-through tabular-nums ${sub}`}>{was}</span>}
        </div>
        {product.sizes.length > 0 && (
          <p className={`m-0 mt-0.5 truncate text-[11.5px] tracking-[.04em] ${sub}`}>{product.sizes.join(" · ")}</p>
        )}
      </div>
    </div>
  );
}
