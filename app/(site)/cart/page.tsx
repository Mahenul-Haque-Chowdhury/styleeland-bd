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

  if (!mounted) {
    return <section className="mx-auto max-w-[1000px] px-5 pb-16 pt-14" />;
  }

  // After a successful order we clearCart() then navigate to the confirmation
  // page. Hold a "placing order" state here so the cart doesn't flash the
  // empty state during that hand-off.
  if (submitting && lines.length === 0) {
    return (
      <section className="mx-auto flex min-h-[60vh] max-w-[480px] flex-col items-center justify-center px-5 pb-16 pt-14 text-center">
        <div className="vs-spinner mb-6" />
        <h1 className="m-0 font-display text-xl font-extrabold uppercase tracking-[.04em]">Placing your order</h1>
        <p className="mt-2 text-sm text-muted">Hang tight, taking you to your confirmation…</p>
      </section>
    );
  }

  if (lines.length === 0) {
    return (
      <section className="mx-auto max-w-[640px] px-5 pb-16 pt-14 text-center">
        <h1 className="m-0 mb-3 font-display text-[28px] font-extrabold uppercase">Your cart is empty</h1>
        <Link href="/shop" className="mt-4 inline-block bg-ink p-[14px_28px] text-[11.5px] font-bold uppercase tracking-[.18em] text-paper">
          Shop now
        </Link>
      </section>
    );
  }

  return (
    <section className="vs-fade-in mx-auto max-w-[1000px] px-5 pb-16 pt-14">
      <h1
        className="m-0 mb-7 font-display font-extrabold uppercase tracking-[.01em]"
        style={{ fontSize: "clamp(28px,4vw,46px)", lineHeight: 1 }}
      >
        Your cart
      </h1>

      <div className="grid grid-cols-1 gap-9 lg:grid-cols-[1fr_380px]">
        <div className="flex flex-col gap-8">
          <div className="flex flex-col gap-3.5">
            {lines.map((l) => (
              <div key={l.key} className="flex flex-col gap-3.5 border border-hairline bg-white p-3.5 sm:flex-row sm:items-center">
                <div className="flex gap-3.5">
                  <div className="relative h-20 w-16 flex-none overflow-hidden bg-placeholder">
                    <ProductImage src={l.product.image} alt={l.product.name} label="Item" />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="text-sm font-semibold leading-[1.35]">{l.product.name}</span>
                    <span className="text-[12.5px] text-muted">Size {l.size}</span>
                    <span className="font-display text-base font-extrabold">{formatTk(priceToNumber(l.product.price))}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3.5 sm:justify-end">
                  <div className="flex border border-hairline-2 bg-white">
                    <button onClick={() => setQty(l.key, l.qty - 1)} className="vs-pressable w-9 border-none bg-none text-[15px] text-ink">
                      −
                    </button>
                    <span className="flex w-9 items-center justify-center text-sm font-bold">{l.qty}</span>
                    <button onClick={() => setQty(l.key, l.qty + 1)} className="vs-pressable w-9 border-none bg-none text-[15px] text-ink">
                      +
                    </button>
                  </div>
                  <button
                    onClick={() => removeLine(l.key)}
                    className="vs-pressable border-none bg-none text-xs font-bold uppercase tracking-[.12em] text-accent"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-3">
            <h2 className="m-0 text-[11px] font-bold uppercase tracking-[.24em] text-accent">Delivery details</h2>
            <div className="flex flex-col gap-2.25">
              <label className="text-[10.5px] font-bold uppercase tracking-[.18em] text-muted">Full name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="আপনার নাম / Your name"
                className="border border-hairline-2 bg-white p-[13px_14px] text-sm outline-none transition-colors focus:border-ink"
              />
            </div>
            <div className="flex flex-col gap-2.25">
              <label className="text-[10.5px] font-bold uppercase tracking-[.18em] text-muted">Mobile number</label>
              <input
                value={phone}
                onChange={(e) => setPhone(normalizePhoneInput(e.target.value))}
                type="tel"
                inputMode="numeric"
                placeholder="01XXXXXXXXX"
                className="border border-hairline-2 bg-white p-[13px_14px] text-sm outline-none transition-colors focus:border-ink"
              />
              <span className={`text-xs ${phone.length > 0 && !isValidBdPhone(phone) ? "text-accent" : "text-muted"}`}>
                সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন
                {phone.length > 0 && !isValidBdPhone(phone) && ` (${phone.length}/11)`}
              </span>
              <span className="text-xs text-muted">অর্ডার অসম্পূর্ণ থাকলেও সহায়তার জন্য আপনার দেওয়া তথ্য সংরক্ষিত হবে।</span>
            </div>
            <div className="flex flex-col gap-2.25">
              <label className="text-[10.5px] font-bold uppercase tracking-[.18em] text-muted">Delivery address</label>
              <textarea
                value={addr}
                onChange={(e) => setAddr(e.target.value)}
                rows={2}
                placeholder="House, road, area, district"
                className="resize-y border border-hairline-2 bg-white p-[13px_14px] text-sm outline-none transition-colors focus:border-ink"
              />
            </div>

            <div className="flex flex-col gap-2.25">
              <label className="text-[10.5px] font-bold uppercase tracking-[.18em] text-muted">
                Special note <span className="normal-case text-muted-2">(optional)</span>
              </label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                maxLength={500}
                placeholder="e.g. Call before arriving, leave with security guard, gift wrap…"
                className="resize-y border border-hairline-2 bg-white p-[13px_14px] text-sm outline-none transition-colors focus:border-ink"
              />
            </div>

            {freeDelivery ? (
              <div className="flex items-center justify-center gap-2 border border-emerald-500/40 bg-emerald-50 p-[13px_14px] text-sm font-bold text-emerald-700">
                🚚 এই অর্ডারে ডেলিভারি চার্জ ফ্রি
              </div>
            ) : (
            <div className="flex flex-col gap-2.25">
              <label className="text-[10.5px] font-bold uppercase tracking-[.18em] text-muted">Delivery zone</label>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {(["inside", "outside"] as DeliveryZone[]).map((z) => (
                  <label
                    key={z}
                    className="flex cursor-pointer items-center justify-between gap-2 border p-[13px_14px] transition-colors duration-150"
                    style={{ borderColor: zone === z ? "#0c2747" : "#d2d9e3", background: zone === z ? "#0c2747" : "#fff" }}
                  >
                    <span className="flex items-center gap-2.5">
                      <input
                        type="radio"
                        name="delivery-zone"
                        checked={zone === z}
                        onChange={() => setManualZone(z)}
                        className="h-4 w-4 accent-accent"
                      />
                      <span
                        className="text-sm font-semibold"
                        style={{ color: zone === z ? "#f4f6f9" : "#0c2747" }}
                      >
                        {z === "inside" ? "Inside Dhaka" : "Outside Dhaka"}
                      </span>
                    </span>
                    <span
                      className="text-sm font-bold"
                      style={{ color: zone === z ? "#f4f6f9" : "#0c2747" }}
                    >
                      {formatTk(DELIVERY_FEES[z])}
                    </span>
                  </label>
                ))}
              </div>
              {!zone && addr.trim() && (
                <span className="text-[11px] text-muted-2">We couldn&apos;t guess your zone, please pick one above.</span>
              )}
            </div>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="border border-hairline bg-white p-5">
            <h2 className="m-0 mb-4 text-[11px] font-bold uppercase tracking-[.24em] text-accent">Order summary</h2>
            <div className="flex flex-col gap-2.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted">Subtotal</span>
                <span className="font-semibold">{formatTk(subtotalNum)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">
                  Delivery{!freeDelivery && zone ? ` (${zone === "inside" ? "Inside" : "Outside"} Dhaka)` : ""}
                </span>
                {freeDelivery ? (
                  <span className="font-bold text-emerald-600">ফ্রি</span>
                ) : (
                  <span className="font-semibold">{zone ? formatTk(deliveryFee) : "Select zone"}</span>
                )}
              </div>
              <div className="flex items-center justify-between border-t border-hairline pt-2.5 text-base font-bold uppercase tracking-[.08em]">
                <span>Total</span>
                <span className="font-display text-xl">{formatTk(grandTotal)}</span>
              </div>
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-2.75 border border-hairline-2 bg-white p-[13px_14px]">
            <input
              type="checkbox"
              checked={cod}
              onChange={(e) => setCod(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-accent"
            />
            <span className="text-[12.5px] leading-relaxed text-muted">
              I confirm this order and will pay <strong className="text-ink">{formatTk(grandTotal)}</strong> in cash when the
              courier arrives.
            </span>
          </label>

          <button
            onClick={handleCheckout}
            disabled={submitting}
            className="vs-pressable p-4.25 text-xs font-bold uppercase tracking-[.2em] text-paper transition-colors disabled:opacity-60"
            style={{ background: valid ? "#1d63c9" : "#0c2747" }}
          >
            {submitting ? "Placing order…" : "Confirm order"}
          </button>
          <span className="text-center text-[11.5px] text-muted-2">
            {submitError
              ? submitError
              : touched && !valid
              ? "Please add your name (at least 2 characters), an 11-digit mobile number, address (at least 5 characters), delivery zone, and confirm COD."
              : "No advance payment. We call to confirm before dispatch."}
          </span>
        </div>
      </div>
    </section>
  );
}
