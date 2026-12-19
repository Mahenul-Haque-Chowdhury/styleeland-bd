"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Product } from "@/lib/products";
import { priceToNumber, formatTk } from "@/lib/products";
import { useCart } from "./CartProvider";
import { mpTrackDedup } from "@/lib/metaPixel";
import { waLink, normalizeBdNumber, DEFAULT_WHATSAPP_NUMBER } from "@/lib/whatsapp";
import { useColorPhoto } from "./ColorPhotoProvider";
import { ColorPicker, SizeChartButton } from "./ProductOptions";

const NO_SIZE = "One Size";

export function ProductPageActions({ product, whatsappNumber }: { product: Product; whatsappNumber: string }) {
  const { addToCart } = useCart();
  const router = useRouter();
  const hasSizes = product.sizes.length > 0;
  const outOfStock = new Set(product.outOfStockSizes);
  // No size is preselected -- the customer must pick one explicitly.
  const [size, setSize] = useState<string>(hasSizes ? "" : NO_SIZE);
  const [qty, setQty] = useState(1);
  const [sizeWarn, setSizeWarn] = useState(false);
  const colors = product.colors ?? [];
  // One colour: implied. Several: the customer must pick.
  const [color, setColor] = useState<string>(colors.length === 1 ? colors[0] : "");
  const { showColor } = useColorPhoto();
  const needColor = colors.length > 1 && !color;

  const selectedIsOutOfStock = hasSizes && outOfStock.has(size);
  const needSize = !size;
  const disabled = selectedIsOutOfStock;

  // Filled in after mount so the WhatsApp href matches between server and
  // client on first render (window is not available during SSR/prerender).
  const [productUrl, setProductUrl] = useState("");
  useEffect(() => {
    const frame = requestAnimationFrame(() => setProductUrl(`${window.location.origin}/product/${product.slot}`));
    return () => cancelAnimationFrame(frame);
  }, [product.slot]);

  // Meta ViewContent, once per product view.
  useEffect(() => {
    mpTrackDedup("ViewContent", {
      content_ids: [product.slot],
      content_name: product.name,
      content_type: "product",
      value: Math.round(priceToNumber(product.price)),
      currency: "BDT",
    });
  }, [product.slot, product.name, product.price]);

  const waHref = useMemo(() => {
    const unitPrice = priceToNumber(product.price);
    const lines = [
      "আসসালামু আলাইকুম, আমি অর্ডার করতে চাই:",
      "",
      `পণ্য: ${product.name}`,
      ...(hasSizes ? [`সাইজ: ${size || "আলোচনা করে ঠিক করব"}`] : []),
      ...(colors.length > 0 ? [`কালার: ${color || "আলোচনা করে ঠিক করব"}`] : []),
      `পরিমাণ: ${qty}`,
      `দাম: ${formatTk(unitPrice)} (প্রতিটি)`,
      ...(productUrl ? [`লিংক: ${productUrl}`] : []),
    ];
    return waLink(whatsappNumber, lines.join("\n"));
  }, [product.price, product.name, hasSizes, size, colors.length, color, qty, productUrl, whatsappNumber]);

  // Same number as WhatsApp (site setting, else the default).
  const callDigits = normalizeBdNumber(whatsappNumber || DEFAULT_WHATSAPP_NUMBER);
  const callLocal = callDigits.startsWith("880") ? "0" + callDigits.slice(3) : callDigits;

  // "Added" confirmation on the Add to bag button; resets after a moment.
  const [added, setAdded] = useState(false);
  useEffect(() => {
    if (!added) return;
    const t = setTimeout(() => setAdded(false), 2200);
    return () => clearTimeout(t);
  }, [added]);

  function handleAddToBag() {
    if (disabled) return;
    if (needSize || needColor) {
      setSizeWarn(true);
      return;
    }
    addToCart(product, size, qty, color);
    setAdded(true);
  }

  function handleBuyNow() {
    if (disabled) return;
    if (needSize || needColor) {
      setSizeWarn(true);
      return;
    }
    // InitiateCheckout is fired once by the cart page when it opens, so it is
    // not fired here as well (that double-counted every Buy Now).
    addToCart(product, size, qty, color);
    router.push("/cart");
  }

  return (
    <div className="@container flex flex-col gap-5">
      <ColorPicker colors={colors} value={color} onChange={(c) => { setColor(c); showColor(c); }} warn={sizeWarn} />

      {hasSizes && (
        <div className="flex flex-col gap-2.5">
          <div className="flex items-baseline justify-between">
            <span className="flex items-baseline gap-3">
              <span className="text-[13px] font-semibold text-ink">Size</span>
              <SizeChartButton chart={product.sizeChart ?? ""} productName={product.name} />
            </span>
            <span className={`text-xs font-bold tracking-[.04em] ${needSize && sizeWarn ? "text-sale" : "text-muted-2"}`}>
              {selectedIsOutOfStock ? "Out of stock" : needSize ? "সাইজ সিলেক্ট করুন" : `Selected: ${size}`}
            </span>
          </div>
          <div
            className={`flex flex-wrap gap-2 rounded-md p-1 transition-shadow ${needSize && sizeWarn ? "ring-2 ring-sale ring-offset-2" : ""}`}
          >
            {product.sizes.map((s) => {
              const oos = outOfStock.has(s);
              const active = size === s;
              return (
                <button
                  key={s}
                  onClick={() => !oos && setSize(s)}
                  disabled={oos}
                  aria-pressed={active}
                  title={oos ? "Out of stock" : undefined}
                  className={`vs-pressable relative flex h-10 min-w-12 items-center justify-center overflow-hidden rounded px-3.5 text-[13px] font-semibold outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 disabled:cursor-not-allowed ${
                    oos
                      ? "bg-placeholder text-muted-3"
                      : active
                        ? "bg-ink text-paper shadow-card-hover"
                        : "bg-paper text-ink ring-1 ring-hairline-2 hover:ring-ink"
                  }`}
                >
                  {s}
                  {oos && (
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          "linear-gradient(to top left, transparent calc(50% - 0.5px), #B8B3A8 calc(50% - 0.5px), #B8B3A8 calc(50% + 0.5px), transparent calc(50% + 0.5px))",
                      }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-2.5">
        {/* Quantity and both buttons share a row when the card is wide enough. */}
        <div className="flex flex-wrap gap-2.5 @md:flex-nowrap">
          <div role="group" aria-label="Quantity" className="inline-flex h-11 w-fit flex-none items-stretch rounded bg-paper p-1 ring-1 ring-hairline-2">
            <button
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              disabled={qty <= 1}
              aria-label="Decrease quantity"
              className="vs-pressable flex w-9 items-center justify-center rounded-full text-ink outline-none transition-colors hover:bg-ink hover:text-paper focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ink disabled:pointer-events-none disabled:text-muted-3"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M5 12h14" />
              </svg>
            </button>
            <span className="flex min-w-8 items-center justify-center text-[14px] font-bold tabular-nums">
              {qty}
            </span>
            <button
              onClick={() => setQty((q) => Math.min(10, q + 1))}
              disabled={qty >= 10}
              aria-label="Increase quantity"
              className="vs-pressable flex w-9 items-center justify-center rounded-full text-ink outline-none transition-colors hover:bg-ink hover:text-paper focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ink disabled:pointer-events-none disabled:text-muted-3"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </button>
          </div>
          <div className="grid w-full min-w-0 grid-cols-[2fr_3fr] gap-2.5 @md:flex-1">
          <button
            onClick={handleAddToBag}
            disabled={disabled}
            aria-live="polite"
            className={`vs-pressable flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded px-3 h-11 text-[13px] font-semibold outline-none ring-1 transition-colors focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 disabled:opacity-45 ${
              added ? "bg-emerald-50 text-emerald-700 ring-emerald-500/40" : "bg-white text-ink ring-ink hover:bg-ink hover:text-paper"
            }`}
          >
            {added ? (
              <>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden>
                  <path d="m5 12 5 5 9-10" />
                </svg>
                Added
              </>
            ) : (
              <>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden>
                  <path d="M6 7h12l-1 13H7L6 7Z" />
                  <path d="M9 7a3 3 0 0 1 6 0" />
                </svg>
                Add to bag
              </>
            )}
          </button>
          <button
            onClick={handleBuyNow}
            disabled={disabled}
            className="vs-pressable flex w-full items-center justify-center gap-2 whitespace-nowrap rounded bg-ink h-11 px-3 text-[14.5px] font-bold text-paper shadow-card-hover outline-none transition-colors hover:bg-ink-soft focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 disabled:opacity-45"
          >
            Buy Now
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
          </div>
        </div>

        <div className="grid gap-2.5 @md:grid-cols-2">
        <a
          href={disabled ? undefined : waHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-disabled={disabled}
          onClick={(e) => {
            if (disabled) {
              e.preventDefault();
              return;
            }
            mpTrackDedup("Contact", {
              channel: "whatsapp",
              source: "product",
              content_ids: [product.slot],
              content_name: product.name,
            });
          }}
          className="vs-pressable flex w-full items-center justify-center gap-2 rounded h-11 px-3 text-[13px] font-semibold text-white outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 aria-disabled:pointer-events-none aria-disabled:opacity-45"
          style={{ backgroundColor: "#25D366" }}
        >
          <svg width="18" height="18" viewBox="0 0 32 32" fill="currentColor" aria-hidden>
            <path d="M16.003 3.2c-7.06 0-12.8 5.74-12.8 12.8 0 2.257.59 4.46 1.712 6.403L3.2 28.8l6.57-1.723a12.74 12.74 0 0 0 6.233 1.588h.005c7.06 0 12.8-5.74 12.8-12.8s-5.74-12.8-12.805-12.8Zm0 23.04h-.004a10.62 10.62 0 0 1-5.412-1.48l-.388-.23-4.03 1.057 1.075-3.93-.253-.403a10.6 10.6 0 0 1-1.625-5.654c0-5.86 4.77-10.63 10.635-10.63 2.84 0 5.51 1.107 7.517 3.117a10.56 10.56 0 0 1 3.112 7.52c0 5.86-4.77 10.63-10.634 10.63Zm5.83-7.96c-.32-.16-1.89-.933-2.183-1.04-.293-.107-.507-.16-.72.16-.213.32-.826 1.04-1.013 1.253-.187.213-.373.24-.693.08-.32-.16-1.35-.498-2.57-1.586-.95-.847-1.592-1.893-1.779-2.213-.187-.32-.02-.493.14-.652.144-.143.32-.373.48-.56.16-.187.213-.32.32-.533.107-.213.053-.4-.027-.56-.08-.16-.72-1.733-.986-2.373-.26-.624-.524-.54-.72-.55l-.613-.01c-.213 0-.56.08-.853.4-.293.32-1.12 1.093-1.12 2.666 0 1.573 1.146 3.093 1.306 3.306.16.213 2.253 3.44 5.46 4.826.763.33 1.36.527 1.824.674.767.244 1.464.21 2.016.127.615-.092 1.89-.773 2.156-1.52.266-.746.266-1.386.186-1.52-.08-.133-.293-.213-.613-.373Z" />
          </svg>
          WhatsApp-এ অর্ডার করুন
        </a>

        <a
              href={`tel:+${callDigits}`}
              onClick={() =>
                mpTrackDedup("Contact", { channel: "phone", source: "product", content_ids: [product.slot], content_name: product.name })
              }
              className="vs-pressable flex w-full items-center justify-center gap-2 rounded bg-white h-11 px-3 text-[13px] font-semibold text-ink ring-1 ring-hairline-2 outline-none transition-colors hover:ring-ink focus-visible:ring-2 focus-visible:ring-ink"
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden>
                <path d="M5 4h3.5l1.7 4.3-2.2 1.4a11 11 0 0 0 5.3 5.3l1.4-2.2L19 14.5V18a2 2 0 0 1-2.2 2A15.8 15.8 0 0 1 3 6.2 2 2 0 0 1 5 4Z" />
              </svg>
              <span className="whitespace-nowrap">কল করে অর্ডার</span>
              <span className="whitespace-nowrap tabular-nums text-muted-2">· {callLocal}</span>
            </a>
        </div>
      </div>
    </div>
  );
}
