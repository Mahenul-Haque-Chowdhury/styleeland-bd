"use client";

import type { Product } from "@/lib/products";
import { priceToNumber, formatTk } from "@/lib/products";
import { ProductImage } from "./ProductImage";
import { useCartPicker } from "./CartPickerProvider";

export function ProductCard({ product, dark = false }: { product: Product; dark?: boolean }) {
  const { openPicker } = useCartPicker();
  const href = `/product/${product.slot}`;
  const price = formatTk(priceToNumber(product.price));
  const was = formatTk(priceToNumber(product.was));

  const shell = dark
    ? "border border-white/12 bg-ink-soft hover:border-accent"
    : "border border-card-line bg-white shadow-card hover:shadow-card-hover";
  const badge = "bg-accent text-white";
  const catText = dark ? "text-muted-3" : "text-muted-2";
  const titleText = dark ? "text-paper" : "text-ink";
  const priceText = dark ? "text-paper" : "text-ink";
  const wasText = dark ? "text-accent-tint decoration-accent-tint/70" : "text-accent decoration-accent/60";
  const chip = dark ? "border-white/25 text-paper/80" : "border-hairline-2 text-muted";
  const cta = dark
    ? "bg-accent text-paper hover:bg-paper hover:text-ink"
    : "bg-ink text-paper hover:bg-accent";

  return (
    <div
      className={`group flex flex-col transition-[transform,border-color,box-shadow] duration-250 ease-out hover:-translate-y-1 ${shell}`}
    >
      <a
        href={href}
        className="relative block aspect-square overflow-hidden bg-white"
      >
        <ProductImage
          src={product.image}
          alt={product.name}
          label={dark ? "Combo photo" : "Product photo"}
          fit="contain"
        />
        {product.off && (
          <span
            className={`pointer-events-none absolute left-2.5 top-2.5 px-1.75 py-1 text-[10px] font-bold tracking-[.08em] sm:left-3 sm:top-3 sm:px-2 sm:py-1.5 sm:text-[10.5px] sm:tracking-[.1em] ${badge}`}
          >
            {product.off}
          </span>
        )}
      </a>

      <div className="flex flex-1 flex-col gap-2 p-3 sm:gap-2.5 sm:p-4">
        <div className={`text-[9.5px] font-bold uppercase tracking-[.16em] sm:text-[10.5px] sm:tracking-[.18em] ${catText}`}>
          {product.cat}
        </div>

        <a href={href} className="no-underline">
          <h3
            className={`m-0 line-clamp-2 min-h-[2.6em] text-[13px] font-semibold leading-[1.3] sm:text-[14.5px] sm:leading-[1.35] ${titleText}`}
          >
            {product.name}
          </h3>
        </a>

        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span
            className={`font-display text-[18px] font-extrabold leading-none tracking-[.01em] tabular-nums sm:text-[21px] ${priceText}`}
          >
            {price}
          </span>
          <span className={`text-[12px] line-through tabular-nums sm:text-[13px] ${wasText}`}>{was}</span>
        </div>

        {product.sizes.length > 0 && (
          <>
            {/* Mobile: one compact line, never wraps */}
            <p className={`m-0 flex items-baseline gap-1.5 truncate text-[11px] sm:hidden ${catText}`}>
              <span className="font-bold uppercase tracking-[.1em]">Sizes</span>
              <span className="tracking-[.04em]">{product.sizes.join(" · ")}</span>
            </p>
            {/* Desktop: chips */}
            <div className="hidden flex-wrap gap-1.5 sm:flex">
              {product.sizes.map((s) => (
                <span
                  key={s}
                  className={`border px-1.75 py-1 text-[10.5px] font-bold tracking-[.06em] ${chip}`}
                >
                  {s}
                </span>
              ))}
            </div>
          </>
        )}

        <button
          onClick={() => openPicker(product)}
          className={`vs-pressable mt-auto p-2.75 text-[10.5px] font-bold uppercase tracking-[.16em] transition-colors sm:p-3.5 sm:text-[11.5px] sm:tracking-[.18em] ${cta}`}
        >
          Add to cart
        </button>
      </div>
    </div>
  );
}
