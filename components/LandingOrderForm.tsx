"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Product } from "@/lib/products";
import { priceToNumber } from "@/lib/products";
import { mpTrack, mpTrackDedup, mpSetUser, splitName, guessCity, fbCookies } from "@/lib/metaPixel";
import { purchaseEventId } from "@/lib/metaEvents";
import { type DeliveryZone, DELIVERY_FEES } from "@/lib/deliveryZone";
import { waLink } from "@/lib/whatsapp";
import { normalizePhoneInput, isValidBdPhone } from "@/lib/phoneInput";
import { useCheckoutTracking } from "@/lib/useCheckoutTracking";
import { useColorPhoto } from "./ColorPhotoProvider";
import { ProductImage } from "./ProductImage";
import { ColorPicker, SizeChartButton } from "./ProductOptions";

const tk = (n: number) => "৳" + n.toLocaleString("en-US");

// Contact details are kept in sessionStorage so switching between colour
// variants (which reloads the /lp/ page) doesn't wipe what the customer
// already typed. Cleared once an order is placed.
const DRAFT_KEY = "styleeland-lp-draft";

type Draft = { name: string; phone: string; addr: string; zone: DeliveryZone };

function readDraft(): Partial<Draft> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.sessionStorage.getItem(DRAFT_KEY) || "{}");
  } catch {
    return {};
  }
}

export function LandingOrderForm({
  product,
  freeDelivery = false,
  whatsappNumber = "",
}: {
  product: Product;
  freeDelivery?: boolean;
  whatsappNumber?: string;
}) {
  const hasSizes = product.sizes.length > 0;
  const outOfStock = useMemo(() => new Set(product.outOfStockSizes), [product.outOfStockSizes]);

  // Lazy initial state seeded from the saved draft (empty on the server).
  // The whole form is gated on `mounted` below so the server and first
  // client render are identical and this can't cause a hydration mismatch.
  const [size, setSize] = useState<string>("");
  const colors = product.colors ?? [];
  const [color, setColor] = useState<string>(colors.length === 1 ? colors[0] : "");
  const { photo, showColor } = useColorPhoto();
  const [name, setName] = useState(() => readDraft().name ?? "");
  const [phone, setPhone] = useState(() => normalizePhoneInput(readDraft().phone ?? ""));
  const [addr, setAddr] = useState(() => readDraft().addr ?? "");
  const [manualZone, setManualZone] = useState<DeliveryZone>(() => {
    const z = readDraft().zone;
    return z === "inside" || z === "outside" ? z : "outside";
  });
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  // Persist details as they change so switching variants keeps them.
  useEffect(() => {
    if (!mounted) return;
    try {
      window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ name, phone, addr, zone: manualZone }));
    } catch {
      // sessionStorage unavailable -- fine, the field just won't persist
    }
  }, [mounted, name, phone, addr, manualZone]);
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [ref, setRef] = useState<string | null>(null);
  const checkoutTracking = useCheckoutTracking({
    name, phone, addr, note: "", source: `/lp/${product.slot}`,
    items: [{ productSlot: product.slot, productName: product.name, size, qty: 1 }],
  }, mounted && !ref);

  const unitPrice = priceToNumber(product.price);
  const wasPrice = priceToNumber(product.was);
  const zone = manualZone;
  const deliveryFee = freeDelivery ? 0 : DELIVERY_FEES[zone];
  const grandTotal = unitPrice + deliveryFee;

  const sizeOk = !hasSizes || (!!size && !outOfStock.has(size));
  const colorOk = colors.length <= 1 || !!color;
  const valid = name.trim().length >= 2 && isValidBdPhone(phone) && addr.trim().length >= 5 && sizeOk && colorOk;

  // Meta ViewContent, once per landing-page view (Pixel + CAPI, deduped).
  useEffect(() => {
    mpTrackDedup("ViewContent", {
      content_ids: [product.slot],
      content_name: product.name,
      content_type: "product",
      value: Math.round(unitPrice),
      currency: "BDT",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.slot]);

  // Push whatever contact data we have into the pixel's Advanced Matching so
  // subsequent events (and Purchase) match better. Cheap to call repeatedly.
  function refreshMatch() {
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 11 && !name.trim() && !addr.trim()) return;
    const { fn, ln } = splitName(name);
    mpSetUser({
      ph: digits.length >= 11 ? digits : undefined,
      fn,
      ln,
      ct: guessCity(addr),
      country: "bd",
    });
  }

  // Meta InitiateCheckout, once, when the customer starts filling the form.
  const icTracked = useRef(false);
  function trackInitiateCheckout() {
    refreshMatch();
    if (icTracked.current) return;
    icTracked.current = true;
    mpTrackDedup("InitiateCheckout", {
      content_ids: [product.slot],
      content_name: product.name,
      num_items: 1,
      value: Math.round(unitPrice),
      currency: "BDT",
    });
  }

  async function handleSubmit() {
    if (!valid) {
      setTouched(true);
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      const { fbp, fbc } = fbCookies();
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productSlot: product.slot,
          productName: product.name,
          size: hasSizes ? size : "One Size",
          color,
          qty: 1,
          total: product.price,
          name: name.trim(),
          phone: phone.trim(),
          checkoutDraftId: checkoutTracking.getId(),
          addr: addr.trim(),
          deliveryFee,
          // Meta CAPI pass-through: server fires the Purchase event off the
          // real order row, deduped against the client Pixel Purchase below.
          fbp,
          fbc,
          fbEventSourceUrl: typeof window !== "undefined" ? window.location.href : undefined,
          isCheckoutPrimary: true,
          checkoutValue: grandTotal,
          checkoutNumItems: 1,
          checkoutContentIds: [product.slot],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "অর্ডারটি সম্পন্ন করা যায়নি। একটু পরে আবার চেষ্টা করুন।");
      checkoutTracking.complete();
      setRef(data.ref);
      try {
        window.sessionStorage.removeItem(DRAFT_KEY);
      } catch {
        // ignore
      }
      // Full match data is available now -- register it before Purchase.
      refreshMatch();
      // Ref-derived event_id so this browser Purchase deduplicates against
      // the server-side CAPI Purchase fired from the order row.
      mpTrack(
        "Purchase",
        {
          content_ids: [product.slot],
          content_name: product.name,
          content_type: "product",
          num_items: 1,
          value: Math.round(grandTotal),
          currency: "BDT",
          order_id: data.ref,
        },
        purchaseEventId(data.ref)
      );
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "অর্ডারটি সম্পন্ন করা যায়নি। একটু পরে আবার চেষ্টা করুন।");
    } finally {
      setSubmitting(false);
    }
  }

  if (ref) {
    const waText = `আসসালামু আলাইকুম, আমার অর্ডার নম্বর ${ref} নিয়ে একটু কথা বলতে চাই।`;
    return (
      <div id="order" className="flex flex-col items-center gap-3.5 border border-hairline bg-white p-8 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-save text-[26px] text-white">✓</div>
        <h3 className="m-0 font-display text-2xl">অর্ডার কনফার্ম হয়েছে</h3>
        <p className="m-0 max-w-80 text-sm leading-relaxed text-muted">
          অর্ডার টি কনফার্ম করার জন্য খুব শীঘ্রই আপনাকে কল করা হবে। অর্ডার নম্বর{" "}
          <strong className="text-ink">{ref}</strong>। প্রোডাক্ট হাতে পেয়ে ক্যাশ পেমেন্ট করুন।
        </p>
        <a
          href={waLink(whatsappNumber, waText)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => mpTrackDedup("Contact", { channel: "whatsapp", source: "order-confirmation" })}
          className="mt-1 flex w-full max-w-80 items-center justify-center gap-2 rounded bg-[#25D366] p-3.5 text-sm font-bold text-white transition-transform hover:scale-[1.02]"
        >
          <svg width="20" height="20" viewBox="0 0 32 32" fill="currentColor" aria-hidden>
            <path d="M16.003 3.2c-7.06 0-12.8 5.74-12.8 12.8 0 2.257.59 4.46 1.712 6.403L3.2 28.8l6.57-1.723a12.74 12.74 0 0 0 6.233 1.588h.005c7.06 0 12.8-5.74 12.8-12.8s-5.74-12.8-12.805-12.8Zm0 23.04h-.004a10.62 10.62 0 0 1-5.412-1.48l-.388-.23-4.03 1.057 1.075-3.93-.253-.403a10.6 10.6 0 0 1-1.625-5.654c0-5.86 4.77-10.63 10.635-10.63 2.84 0 5.51 1.107 7.517 3.117a10.56 10.56 0 0 1 3.112 7.52c0 5.86-4.77 10.63-10.634 10.63Zm5.83-7.96c-.32-.16-1.89-.933-2.183-1.04-.293-.107-.507-.16-.72.16-.213.32-.826 1.04-1.013 1.253-.187.213-.373.24-.693.08-.32-.16-1.35-.498-2.57-1.586-.95-.847-1.592-1.893-1.779-2.213-.187-.32-.02-.493.14-.652.144-.143.32-.373.48-.56.16-.187.213-.32.32-.533.107-.213.053-.4-.027-.56-.08-.16-.72-1.733-.986-2.373-.26-.624-.524-.54-.72-.55l-.613-.01c-.213 0-.56.08-.853.4-.293.32-1.12 1.093-1.12 2.666 0 1.573 1.146 3.093 1.306 3.306.16.213 2.253 3.44 5.46 4.826.763.33 1.36.527 1.824.674.767.244 1.464.21 2.016.127.615-.092 1.89-.773 2.156-1.52.266-.746.266-1.386.186-1.52-.08-.133-.293-.213-.613-.373Z" />
          </svg>
          অর্ডার পরিবর্তন বা ভুল হলে হোয়াটস্যাপ করুন
        </a>
      </div>
    );
  }

  const inputCls =
    "border border-hairline-2 bg-white p-[13px_14px] text-sm outline-none transition-colors focus:border-ink";

  // Until mounted, render a fixed-height placeholder so the server output and
  // the first client render match (the fields are seeded from sessionStorage,
  // which is client-only).
  if (!mounted) {
    return <div id="order" className="min-h-[560px] rounded-md border border-hairline bg-white" />;
  }

  return (
    <div id="order" className="flex flex-col gap-4 rounded-md border border-hairline bg-white p-5 shadow-[0_18px_40px_-24px_rgba(22,24,29,.35)] sm:p-6">
      <div className="text-center">
        <h2 className="m-0 font-display text-[22px]">
          অর্ডার করতে সঠিক তথ্য দিয়ে ফর্ম পূরণ করুন
        </h2>
        <p className="m-0 mt-1 text-[12.5px] text-muted">ক্যাশ অন ডেলিভারি • সারা বাংলাদেশে ডেলিভারি</p>
      </div>

      <div className="flex flex-col gap-2.25">
        <label className="text-[11px] font-bold text-muted">
          আপনার নাম <span className="text-sale">*</span>
        </label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onFocus={trackInitiateCheckout}
          placeholder="আপনার পুরো নাম"
          className={inputCls}
        />
      </div>

      <div className="flex flex-col gap-2.25">
        <label className="text-[11px] font-bold text-muted">
          আপনার মোবাইল নাম্বার <span className="text-sale">*</span>
        </label>
        <input
          value={phone}
          onChange={(e) => setPhone(normalizePhoneInput(e.target.value))}
          onFocus={trackInitiateCheckout}
          type="tel"
          inputMode="numeric"
          placeholder="01XXXXXXXXX"
          className={inputCls}
        />
        <span className={`text-xs ${phone.length > 0 && !isValidBdPhone(phone) ? "text-sale" : "text-muted"}`}>
          সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন
          {phone.length > 0 && !isValidBdPhone(phone) && ` (${phone.length}/11)`}
        </span>
        <span className="text-xs text-muted">অর্ডার অসম্পূর্ণ থাকলেও সহায়তার জন্য আপনার দেওয়া তথ্য সংরক্ষিত হবে।</span>
      </div>

      <div className="flex flex-col gap-2.25">
        <label className="text-[11px] font-bold text-muted">
          আপনার সম্পূর্ণ ঠিকানা <span className="text-sale">*</span>
        </label>
        <textarea
          value={addr}
          onChange={(e) => setAddr(e.target.value)}
          onFocus={trackInitiateCheckout}
          rows={2}
          placeholder="বাড়ি, রোড, এলাকা, জেলা"
          className={`resize-y ${inputCls}`}
        />
      </div>

      <ColorPicker colors={colors} value={color} onChange={(c) => { setColor(c); showColor(c); }} warn={touched} />
      {/* The gallery is far above the form, so show the chosen colour here too. */}
      {photo && color && (
        <div className="flex items-center gap-3 rounded-md border border-hairline-2 bg-paper p-2.5" aria-live="polite">
          <div className="relative h-32 w-32 flex-none overflow-hidden rounded bg-white">
            <ProductImage key={photo.url} src={photo.url} alt={`${product.name}, ${color}`} label="" />
          </div>
          <p className="m-0 text-[13px] text-muted">
            আপনার পছন্দের কালার
            <span className="mt-0.5 block text-[15px] font-bold text-ink">{color}</span>
          </p>
        </div>
      )}

      {hasSizes && (
        <div className="flex flex-col gap-2.25">
          <div className="flex justify-end">
            <SizeChartButton chart={product.sizeChart ?? ""} productName={product.name} />
          </div>
          <label className="text-[15px] font-extrabold text-ink">
            সাইজ সিলেক্ট করুন <span className="text-sale">*</span>
          </label>
          <div
            className="flex flex-wrap gap-2.5 p-1"
            style={touched && !size ? { outline: "2px solid #e11d2e", outlineOffset: 2 } : undefined}
          >
            {product.sizes.map((s) => {
              const oos = outOfStock.has(s);
              const active = size === s;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => !oos && setSize(s)}
                  disabled={oos}
                  aria-pressed={active}
                  className="min-w-14 rounded p-[13px_18px] text-lg font-extrabold transition-colors disabled:cursor-not-allowed disabled:opacity-40"
                  style={{
                    border: `2px solid ${active ? "#16181d" : "#d6d7da"}`,
                    background: active ? "#16181d" : "#fff",
                    color: active ? "#ffffff" : "#16181d",
                  }}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {freeDelivery ? (
        <div className="flex items-center justify-center gap-2 border border-emerald-500/40 bg-emerald-50 p-[13px_14px] text-sm font-bold text-emerald-700">
          🚚 এই প্রোডাক্টে ডেলিভারি চার্জ ফ্রি
        </div>
      ) : (
      <div className="flex flex-col gap-2.25">
        <label className="text-[11px] font-bold text-muted">
          ডেলিভারি এরিয়া <span className="text-sale">*</span>
        </label>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {(["inside", "outside"] as DeliveryZone[]).map((z) => {
            const on = zone === z;
            return (
              <label
                key={z}
                className="flex cursor-pointer items-center justify-between gap-2 border p-[13px_14px]"
                style={{ borderColor: on ? "#16181d" : "#d6d7da", background: on ? "#f6f6f6" : "#fff" }}
              >
                <span className="flex items-center gap-2.5">
                  <input
                    type="radio"
                    name="lp-delivery-zone"
                    checked={on}
                    onChange={() => {
                      setManualZone(z);
                      trackInitiateCheckout();
                    }}
                    className="h-4 w-4 accent-ink"
                  />
                  <span className="text-sm font-semibold">
                    {z === "inside" ? "ঢাকার ভিতরে" : "ঢাকার বাহিরে"}
                  </span>
                </span>
                <span className="text-sm font-bold">{tk(DELIVERY_FEES[z])}</span>
              </label>
            );
          })}
        </div>
      </div>
      )}

      <div className="mt-1 flex flex-col gap-2 border border-hairline bg-paper p-4">
        <div className="text-[11px] font-bold uppercase tracking-[.16em] text-muted">আপনার অর্ডার</div>
        <div className="flex items-center justify-between text-sm">
          <span className="pr-3 text-ink">{product.name}</span>
          <span className="font-semibold">{tk(unitPrice)}</span>
        </div>
        {wasPrice > unitPrice && (
          <div className="flex items-center justify-between text-[12.5px] text-muted-2">
            <span>পূর্বের মূল্য</span>
            <span className="line-through">{tk(wasPrice)}</span>
          </div>
        )}
        <div className="flex items-center justify-between text-[12.5px] text-muted">
          <span>ডেলিভারি চার্জ</span>
          {freeDelivery ? (
            <span className="font-bold text-emerald-600">ফ্রি</span>
          ) : (
            <span>{tk(deliveryFee)}</span>
          )}
        </div>
        <div className="flex items-center justify-between border-t border-hairline pt-2 text-base font-bold">
          <span>সর্বমোট</span>
          <span className="font-display text-xl text-ink">{tk(grandTotal)}</span>
        </div>
      </div>

      <div className="border border-dashed border-hairline-2 bg-paper p-2.5 text-center text-[12px] text-muted">
        💵 ক্যাশ অন ডেলিভারি, প্রোডাক্ট হাতে পেয়ে টাকা দিন
      </div>

      <button
        onClick={handleSubmit}
        disabled={submitting}
        className="vs-pressable lp-pulse rounded bg-ink p-4 text-[16px] font-bold text-white transition-colors hover:bg-ink-soft disabled:opacity-60"
      >
        {submitting ? "অর্ডার হচ্ছে..." : `অর্ডার confirm করুন ${tk(grandTotal)}`}
      </button>

      <span className="text-center text-[11.5px] text-muted-2">
        {submitError
          ? submitError
          : touched && !valid
          ? "কমপক্ষে ২ অক্ষরের নাম, ১১ সংখ্যার মোবাইল নম্বর, কমপক্ষে ৫ অক্ষরের ঠিকানা ও সাইজ দিন।"
          : "কোনো অগ্রিম পেমেন্ট নেই। ডিসপ্যাচের আগে আমরা কল করে কনফার্ম করি।"}
      </span>
    </div>
  );
}
