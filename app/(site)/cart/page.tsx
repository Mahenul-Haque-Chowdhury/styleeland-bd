"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/CartProvider";
import { useOrder } from "@/components/OrderProvider";
import { ProductImage } from "@/components/ProductImage";
import { priceToNumber, formatTk } from "@/lib/products";
import { mpTrackDedup, mpSetUser, splitName, guessCity } from "@/lib/metaPixel";
import { type DeliveryZone, DELIVERY_FEES, guessZone } from "@/lib/deliveryZone";
import { useFreeDelivery } from "@/lib/freeDeliveryClient";
import { normalizePhoneInput, isValidBdPhone } from "@/lib/phoneInput";
import { useCheckoutTracking } from "@/lib/useCheckoutTracking";

const ORDER_PHONE_HANDOFF_KEY = "styleeland-last-order-phone";

export default function CartPage() {
  const router = useRouter();
  const { lines, removeLine, setQty, clearCart } = useCart();
  const { placeOrder } = useOrder();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [addr, setAddr] = useState("");
  const [note, setNote] = useState("");
  const [manualZone, setManualZone] = useState<DeliveryZone | null>(null);
  const [cod, setCod] = useState(true);
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const checkoutTracking = useCheckoutTracking({
    name, phone, addr, note, source: "/cart",
    items: lines.map((line) => ({ productSlot: line.product.slot, productName: line.product.name, size: line.size, qty: line.qty })),
  }, mounted && lines.length > 0);

  // The cart is loaded from localStorage on the client only, so the server
  // always renders an empty cart. Wait for mount before branching on
  // lines.length to avoid a hydration mismatch between server and client.
  useEffect(() => {
    // one-shot hydration flag; deliberately runs after the first client paint
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  // Meta InitiateCheckout: fired once when the checkout screen is shown with
  // items in the cart.
  const checkoutTracked = useRef(false);
  useEffect(() => {
    if (checkoutTracked.current || lines.length === 0) return;
    checkoutTracked.current = true;
    const value = lines.reduce((sum, l) => sum + priceToNumber(l.product.price) * l.qty, 0);
    mpTrackDedup("InitiateCheckout", {
      content_ids: lines.map((l) => l.product.slot),
      content_type: "product",
      num_items: lines.reduce((n, l) => n + l.qty, 0),
      value: Math.round(value),
      currency: "BDT",
    });
  }, [lines]);

  // Free delivery when every item's group (or category, if no group) is
  // flagged for it. Overrides the zone fee entirely.
  const cartProducts = useMemo(() => lines.map((l) => l.product), [lines]);
  const { allFree: freeDelivery } = useFreeDelivery(cartProducts);

  // Guess the delivery zone from the address as the customer types, but
  // a manual pick from the radio buttons always wins over the guess.
  const guessedZone = useMemo(() => guessZone(addr), [addr]);
  const zone = manualZone ?? guessedZone;

  const subtotalNum = useMemo(
    () => lines.reduce((sum, l) => sum + priceToNumber(l.product.price) * l.qty, 0),
    [lines]
  );
  const deliveryFee = freeDelivery ? 0 : zone ? DELIVERY_FEES[zone] : 0;
  const grandTotal = subtotalNum + deliveryFee;

  const valid = !!(
    name.trim().length >= 2 &&
    isValidBdPhone(phone) &&
    addr.trim().length >= 5 &&
    (freeDelivery || zone) &&
    cod
  );

  async function handleCheckout() {
    if (!valid) {
      setTouched(true);
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    // Register customer data for Advanced Matching before the order is
    // placed -- the Purchase event fires on the confirmation page and will
    // pick this up, improving Event Match Quality.
    {
      const { fn, ln } = splitName(name);
      mpSetUser({
        ph: phone.replace(/\D/g, ""),
        fn,
        ln,
        ct: guessCity(addr),
        country: "bd",
      });
    }
    try {
      const newRefs = await placeOrder(lines, {
        name: name.trim(),
        phone: phone.trim(),
        addr: addr.trim(),
        deliveryFee,
        note: note.trim() || undefined,
        checkoutDraftId: checkoutTracking.getId(),
      });
      checkoutTracking.complete();
      clearCart();
      try {
        window.sessionStorage.setItem(ORDER_PHONE_HANDOFF_KEY, phone.replace(/\D/g, ""));
      } catch {
        // sessionStorage unavailable -- the confirmation page will just ask for the phone again
      }
      router.push(`/order/${encodeURIComponent(newRefs[0])}`);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not place your order. Please try again.");
      setSubmitting(false);
    }
  }

  const itemCount = lines.reduce((n, l) => n + l.qty, 0);
  const field =
    "w-full rounded-[14px] border border-hairline-2 bg-paper/60 px-4 py-3.5 text-[15px] text-ink outline-none transition-colors placeholder:text-muted-3 focus:border-accent focus:bg-white";
  const label = "text-[13px] font-semibold text-ink";

  if (!mounted) {
    return <section className="mx-auto min-h-[60vh] max-w-[1180px] px-4 pb-16 pt-8" />;
  }

  // After a successful order we clearCart() then navigate to the confirmation
  // page. Hold a "placing order" state here so the cart doesn't flash the
  // empty state during that hand-off.
  if (submitting && lines.length === 0) {
    return (
      <section className="mx-auto flex min-h-[60vh] max-w-[480px] flex-col items-center justify-center px-5 pb-16 pt-14 text-center">
        <div className="vs-spinner mb-6" />
        <h1 className="m-0 font-display text-2xl text-ink">Placing your order</h1>
        <p className="mt-2 text-sm text-muted">Hang tight, taking you to your confirmation…</p>
      </section>
    );
  }

  if (lines.length === 0) {
    return (
      <section className="mx-auto max-w-[640px] px-4 pb-16 pt-10">
        <div className="vs-fade-in rounded-[28px] bg-white px-6 py-14 text-center ring-1 ring-card-line">
          <span aria-hidden className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-accent/10 text-accent">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M6 7h12l-1 13H7L6 7Z" />
              <path d="M9 7a3 3 0 0 1 6 0" />
            </svg>
          </span>
          <h1 className="m-0 font-display text-[30px] text-ink">Your cart is empty</h1>
          <p className="m-0 mt-2 text-sm text-muted">আপনার কার্টে কিছু নেই। Find something you love.</p>
          <Link prefetch={false} href="/shop" className="mt-7 inline-flex rounded-full bg-ink px-7 py-3.5 text-[14px] font-semibold text-paper hover:bg-accent">
            Start shopping
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="vs-fade-in mx-auto max-w-[1180px] px-4 pb-16 pt-6 sm:px-5 sm:pt-8">
      {/* Step header */}
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="eyebrow mb-2">Checkout · চেকআউট</div>
          <h1 className="m-0 font-display text-ink" style={{ fontSize: "clamp(32px,4vw,48px)", lineHeight: 1 }}>
            Your cart
          </h1>
        </div>
        <ol className="m-0 flex list-none items-center gap-2 p-0 text-[12.5px] font-semibold">
          {["Cart", "Details", "Confirm"].map((s, i) => (
            <li key={s} className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-ink text-[11px] text-paper">{i + 1}</span>
              <span className="text-ink">{s}</span>
              {i < 2 && <span aria-hidden className="h-px w-5 bg-hairline-2" />}
            </li>
          ))}
        </ol>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_400px] lg:gap-8">
        <div className="flex flex-col gap-6">
          {/* Items */}
          <div className="rounded-[26px] bg-white p-4 ring-1 ring-card-line sm:p-6">
            <div className="mb-4 flex items-baseline justify-between px-1">
              <h2 className="m-0 font-display text-[22px] text-ink">Items</h2>
              <span className="text-[13px] text-muted-2">{itemCount} {itemCount === 1 ? "item" : "items"}</span>
            </div>
            <ul className="m-0 flex list-none flex-col divide-y divide-hairline p-0">
              {lines.map((l) => (
                <li key={l.key} className="flex gap-4 py-4 first:pt-0 last:pb-0">
                  <Link prefetch={false}
                    href={`/product/${l.product.slot}`}
                    className="relative h-24 w-20 flex-none overflow-hidden rounded-[16px] bg-paper ring-1 ring-card-line"
                  >
                    <ProductImage src={l.product.image} alt={l.product.name} label="Item" />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link prefetch={false} href={`/product/${l.product.slot}`} className="line-clamp-2 text-[14.5px] font-semibold leading-snug text-ink">
                          {l.product.name}
                        </Link>
                        <span className="mt-1 flex flex-wrap gap-1.5">
                          <span className="inline-flex rounded-full bg-paper px-2.5 py-0.5 text-[12px] text-muted">Size {l.size}</span>
                          {l.color && <span className="inline-flex rounded-full bg-paper px-2.5 py-0.5 text-[12px] text-muted">{l.color}</span>}
                        </span>
                      </div>
                      <button
                        onClick={() => removeLine(l.key)}
                        aria-label={`Remove ${l.product.name}`}
                        className="vs-pressable flex h-8 w-8 flex-none items-center justify-center rounded-full text-muted-2 transition-colors hover:bg-paper hover:text-accent"
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                          <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
                        </svg>
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <div className="inline-flex h-9 items-center rounded-full bg-paper p-0.5 ring-1 ring-hairline-2">
                        <button
                          onClick={() => setQty(l.key, l.qty - 1)}
                          aria-label="Decrease quantity"
                          className="vs-pressable flex h-8 w-8 items-center justify-center rounded-full text-ink hover:bg-white"
                        >
                          −
                        </button>
                        <span className="w-7 text-center text-[14px] font-bold tabular-nums">{l.qty}</span>
                        <button
                          onClick={() => setQty(l.key, l.qty + 1)}
                          aria-label="Increase quantity"
                          className="vs-pressable flex h-8 w-8 items-center justify-center rounded-full text-ink hover:bg-white"
                        >
                          +
                        </button>
                      </div>
                      <span className="text-[16px] font-bold tabular-nums text-ink">
                        {formatTk(priceToNumber(l.product.price) * l.qty)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Delivery details */}
          <div className="rounded-[26px] bg-white p-5 ring-1 ring-card-line sm:p-7">
            <h2 className="m-0 font-display text-[22px] text-ink">Delivery details</h2>
            <p className="m-0 mb-5 mt-1 text-[13px] text-muted-2">ডেলিভারির তথ্য দিন · We call to confirm before dispatch.</p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <label htmlFor="co-name" className={label}>Full name</label>
                <input id="co-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="আপনার নাম / Your name" autoComplete="name" className={field} />
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor="co-phone" className={label}>Mobile number</label>
                <input
                  id="co-phone"
                  value={phone}
                  onChange={(e) => setPhone(normalizePhoneInput(e.target.value))}
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  placeholder="01XXXXXXXXX"
                  className={field}
                />
                <span className={`text-[12px] ${phone.length > 0 && !isValidBdPhone(phone) ? "text-accent" : "text-muted-2"}`}>
                  সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন
                  {phone.length > 0 && !isValidBdPhone(phone) && ` (${phone.length}/11)`}
                </span>
              </div>
              <div className="flex flex-col gap-2 sm:col-span-2">
                <label htmlFor="co-addr" className={label}>Delivery address</label>
                <textarea id="co-addr" value={addr} onChange={(e) => setAddr(e.target.value)} rows={2} placeholder="House, road, area, district" autoComplete="street-address" className={`${field} resize-y`} />
              </div>
              <div className="flex flex-col gap-2 sm:col-span-2">
                <label htmlFor="co-note" className={label}>
                  Special note <span className="font-normal text-muted-2">(optional)</span>
                </label>
                <textarea
                  id="co-note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={2}
                  maxLength={500}
                  placeholder="e.g. Call before arriving, leave with security guard, gift wrap…"
                  className={`${field} resize-y`}
                />
              </div>
            </div>
            <p className="m-0 mt-3 text-[11.5px] text-muted-3">অর্ডার অসম্পূর্ণ থাকলেও সহায়তার জন্য আপনার দেওয়া তথ্য সংরক্ষিত হবে।</p>

            <div className="mt-6">
              {freeDelivery ? (
                <div className="flex items-center justify-center gap-2 rounded-[16px] bg-emerald-50 px-4 py-3.5 text-sm font-bold text-emerald-700 ring-1 ring-emerald-500/30">
                  🚚 এই অর্ডারে ডেলিভারি চার্জ ফ্রি
                </div>
              ) : (
                <fieldset className="m-0 border-none p-0">
                  <legend className={`${label} mb-2`}>Delivery zone</legend>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {(["inside", "outside"] as DeliveryZone[]).map((z) => {
                      const on = zone === z;
                      return (
                        <label
                          key={z}
                          className={`flex cursor-pointer items-center justify-between gap-2 rounded-[16px] px-4 py-3.5 ring-1 transition-all duration-150 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent ${
                            on ? "bg-ink text-paper ring-ink" : "bg-paper/60 text-ink ring-hairline-2 hover:ring-ink"
                          }`}
                        >
                          <span className="flex items-center gap-3">
                            <input type="radio" name="delivery-zone" checked={on} onChange={() => setManualZone(z)} className="sr-only" />
                            <span aria-hidden className={`flex h-5 w-5 items-center justify-center rounded-full ring-2 ${on ? "ring-paper" : "ring-hairline-2"}`}>
                              {on && <span className="h-2.5 w-2.5 rounded-full bg-paper" />}
                            </span>
                            <span className="text-[14px] font-semibold">{z === "inside" ? "Inside Dhaka" : "Outside Dhaka"}</span>
                          </span>
                          <span className="text-[14px] font-bold tabular-nums">{formatTk(DELIVERY_FEES[z])}</span>
                        </label>
                      );
                    })}
                  </div>
                  {!zone && addr.trim() && (
                    <span className="mt-2 block text-[12px] text-muted-2">We couldn&apos;t guess your zone, please pick one above.</span>
                  )}
                </fieldset>
              )}
            </div>
          </div>
        </div>

        {/* Summary */}
        <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
          <div className="relative overflow-hidden rounded-[26px] bg-ink p-6 text-paper">
            <div aria-hidden className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-accent/40 blur-3xl" />
            <div className="relative">
              <h2 className="m-0 mb-5 font-display text-[22px] text-paper">Order summary</h2>
              <div className="flex flex-col gap-3 text-[14px]">
                <div className="flex items-center justify-between">
                  <span className="text-paper/65">Subtotal</span>
                  <span className="font-semibold tabular-nums">{formatTk(subtotalNum)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-paper/65">
                    Delivery{!freeDelivery && zone ? ` · ${zone === "inside" ? "Inside" : "Outside"} Dhaka` : ""}
                  </span>
                  {freeDelivery ? (
                    <span className="font-bold text-emerald-300">ফ্রি</span>
                  ) : (
                    <span className="font-semibold tabular-nums">{zone ? formatTk(deliveryFee) : "Select zone"}</span>
                  )}
                </div>
                <div className="mt-2 flex items-end justify-between border-t border-paper/15 pt-4">
                  <span className="text-[14px] font-semibold">Total</span>
                  <span className="text-[30px] font-extrabold leading-none tabular-nums">{formatTk(grandTotal)}</span>
                </div>
              </div>

              <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-[16px] bg-paper/8 p-3.5 ring-1 ring-paper/15">
                <input type="checkbox" checked={cod} onChange={(e) => setCod(e.target.checked)} className="mt-0.5 h-4.5 w-4.5 flex-none accent-accent" />
                <span className="text-[12.5px] leading-relaxed text-paper/75">
                  I confirm this order and will pay <strong className="text-paper">{formatTk(grandTotal)}</strong> in cash when the courier arrives.
                </span>
              </label>

              <button
                onClick={handleCheckout}
                disabled={submitting}
                className={`vs-pressable mt-4 flex w-full items-center justify-center gap-2 rounded-full p-4 text-[15px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper disabled:opacity-60 ${
                  valid ? "bg-accent text-white hover:bg-accent/90" : "bg-paper text-ink hover:bg-white"
                }`}
              >
                {submitting ? "Placing order…" : "Confirm order · অর্ডার করুন"}
              </button>
              <p role={submitError ? "alert" : undefined} className={`m-0 mt-3 text-center text-[12px] ${submitError || (touched && !valid) ? "text-accent-tint" : "text-paper/55"}`}>
                {submitError
                  ? submitError
                  : touched && !valid
                  ? "Please add your name (at least 2 characters), an 11-digit mobile number, address (at least 5 characters), delivery zone, and confirm COD."
                  : "No advance payment. We call to confirm before dispatch."}
              </p>
            </div>
          </div>

          <ul className="m-0 grid list-none grid-cols-3 gap-2 p-0 text-center">
            {[
              ["💵", "Cash on delivery"],
              ["⚡", "Ships in 12h"],
              ["🔁", "Easy returns"],
            ].map(([i, t]) => (
              <li key={t} className="rounded-[16px] bg-white px-2 py-3 ring-1 ring-card-line">
                <span aria-hidden className="block text-lg">{i}</span>
                <span className="mt-1 block text-[11.5px] font-semibold text-ink">{t}</span>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </section>
  );
}
