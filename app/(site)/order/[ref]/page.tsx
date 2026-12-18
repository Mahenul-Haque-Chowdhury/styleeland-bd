"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { priceToNumber } from "@/lib/products";
import { mpTrack, mpTrackDedup, mpSetUser, splitName, guessCity } from "@/lib/metaPixel";
import { purchaseEventId } from "@/lib/metaEvents";
import { waLink } from "@/lib/whatsapp";

type OrderDetail = {
  ref: string;
  productName: string;
  productSlot?: string;
  size: string;
  color?: string;
  qty: number;
  total: string;
  deliveryFee: number;
  name: string;
  addr: string;
  status: string;
  createdAt: string;
};

const statusLabel: Record<string, string> = {
  PENDING: "Pending confirmation",
  CONFIRMED: "Confirmed",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

const HANDOFF_KEY = "styleeland-last-order-phone";
const PURCHASE_TRACKED_KEY = "styleeland-mp-purchased";
type CheckoutSummary = { ref: string; value: number; num_items: number; content_ids: string[] };

// Fire Meta Purchase at most once per order ref, surviving refreshes.
function trackPurchaseOnce(order: OrderDetail, phoneDigits?: string, checkout?: CheckoutSummary) {
  const purchaseRef = checkout?.ref ?? order.ref;
  let seen: string[] = [];
  try {
    seen = JSON.parse(window.localStorage.getItem(PURCHASE_TRACKED_KEY) || "[]");
    if (!Array.isArray(seen)) seen = [];
  } catch {
    seen = [];
  }
  if (seen.includes(purchaseRef)) return;

  // Advanced Matching: register the real customer data before Purchase so
  // Meta can match this conversion to a user (improves Event Match Quality).
  const { fn, ln } = splitName(order.name);
  mpSetUser({
    ph: phoneDigits && phoneDigits.length >= 11 ? phoneDigits : undefined,
    fn,
    ln,
    ct: guessCity(order.addr),
    country: "bd",
  });

  const value = checkout?.value ?? priceToNumber(order.total) * order.qty + (order.deliveryFee || 0);
  // Same ref-derived event_id the server-side CAPI Purchase uses, so Meta
  // deduplicates this browser Purchase against it (one event, two sources).
  mpTrack(
    "Purchase",
    {
      content_name: order.productName,
      num_items: checkout?.num_items ?? order.qty,
      content_type: "product",
      ...(checkout
        ? { content_ids: checkout.content_ids }
        : order.productSlot
          ? { content_ids: [order.productSlot] }
          : {}),
      value: Math.round(value),
      currency: "BDT",
      order_id: purchaseRef,
    },
    purchaseEventId(purchaseRef)
  );

  try {
    window.localStorage.setItem(PURCHASE_TRACKED_KEY, JSON.stringify([...seen, purchaseRef].slice(-50)));
  } catch {
    // best effort
  }
}

export default function OrderConfirmationPage() {
  const { ref } = useParams<{ ref: string }>();
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkedHandoff, setCheckedHandoff] = useState(false);

  async function lookup(phoneDigits: string) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/orders/lookup?ref=${encodeURIComponent(ref)}&phone=${phoneDigits}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Could not find that order");
      setOrder(data.order);
      trackPurchaseOnce(data.order, phoneDigits, data.checkout);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not find that order");
    } finally {
      setLoading(false);
    }
  }

  // Right after checkout, the cart page stashes the phone number used for
  // the order in sessionStorage so this page can show the order
  // immediately without asking the customer to re-type their phone. A
  // returning visit (new tab, different session) won't have this, so it
  // falls back to asking for the phone -- same protection as /track-order.
  useEffect(() => {
    async function checkHandoff() {
      let stashed: string | null = null;
      try {
        stashed = window.sessionStorage.getItem(HANDOFF_KEY);
        if (stashed) window.sessionStorage.removeItem(HANDOFF_KEY);
      } catch {
        // sessionStorage unavailable, fall through to manual phone entry
      }
      if (stashed) {
        setPhone(stashed);
        await lookup(stashed);
      }
      setCheckedHandoff(true);
    }
    checkHandoff();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 11) {
      setError("Enter a valid 11-digit mobile number.");
      return;
    }
    lookup(digits);
  }

  // Right after checkout we arrive with the phone stashed in sessionStorage,
  // so `checkedHandoff` is briefly false and then a lookup is in flight.
  // Show a friendly placing-order state instead of a blank page.
  if (!checkedHandoff || (loading && !order)) {
    return (
      <section className="mx-auto flex min-h-[60vh] max-w-[480px] flex-col items-center justify-center px-5 pb-16 pt-14 text-center">
        <div className="vs-spinner mb-6" />
        <h1 className="m-0 font-display text-2xl text-ink">Placing your order</h1>
        <p className="mt-2 text-sm text-muted">Just a moment, confirming the details…</p>
      </section>
    );
  }

  if (!order) {
    return (
      <section className="mx-auto max-w-[520px] px-4 pb-16 pt-10">
       <div className="rounded-[28px] bg-white p-6 ring-1 ring-card-line sm:p-8">
        <div className="mb-6 text-center">
          <div className="mb-3 inline-flex rounded-full bg-accent/10 px-3 py-1 text-[12px] font-semibold text-accent">Order {ref}</div>
          <h1 className="m-0 font-display text-[28px] text-ink">Verify your phone number</h1>
          <p className="mt-2 text-sm text-muted">Enter the mobile number you used to place this order.</p>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="01XXXXXXXXX"
            type="tel"
            inputMode="numeric"
            aria-label="Mobile number"
            className="rounded-[14px] border border-hairline-2 bg-paper/60 px-4 py-3.5 text-[15px] outline-none focus:border-accent focus:bg-white"
          />
          <button
            type="submit"
            disabled={loading}
            className="vs-pressable rounded-full bg-ink p-4 text-[15px] font-semibold text-paper hover:bg-accent disabled:opacity-60"
          >
            {loading ? "Checking…" : "View order"}
          </button>
          {error && <p role="alert" className="text-center text-sm text-accent">{error}</p>}
        </form>
       </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-[720px] px-4 pb-16 pt-8 text-center sm:pt-10">
     <div className="relative overflow-hidden rounded-[32px] bg-ink px-5 pb-8 pt-10 text-paper sm:px-10">
      <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-accent/45 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-28 -left-16 h-64 w-64 rounded-full bg-highlight/20 blur-3xl" />
      <div className="relative">
      <div className="vs-success-badge relative mx-auto mb-5 flex h-18 w-18 items-center justify-center rounded-full bg-accent text-white shadow-lg">
        <svg width="30" height="30" viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <path
            className="vs-tick-path"
            d="M9 16.5l4.5 4.5L23 11"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <h1 className="vs-confirm-step m-0 mb-3 font-display text-paper" style={{ "--step": 0, fontSize: "clamp(30px,4.6vw,44px)", lineHeight: 1.05 } as React.CSSProperties}>
        Thank you, order placed!
      </h1>
      <p
        className="vs-confirm-step m-0 mb-7 text-[15px] leading-relaxed text-paper/70"
        style={{ "--step": 1 } as React.CSSProperties}
      >
        We&apos;ll call you shortly to confirm. Pay cash when it arrives.<br />আমরা শীঘ্রই কল করে অর্ডার কনফার্ম করব।
      </p>
      <a
        href={waLink("", `Hi, I'd like to talk about my order ${order.ref}.`)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => mpTrackDedup("Contact", { channel: "whatsapp", source: "order-confirmation" })}
        className="vs-confirm-step mx-auto flex w-full max-w-[440px] items-center justify-center gap-2 rounded-full bg-[#25D366] p-3.5 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-[1.02]"
        style={{ "--step": 1.5 } as React.CSSProperties}
      >
        <svg width="20" height="20" viewBox="0 0 32 32" fill="currentColor" aria-hidden>
          <path d="M16.003 3.2c-7.06 0-12.8 5.74-12.8 12.8 0 2.257.59 4.46 1.712 6.403L3.2 28.8l6.57-1.723a12.74 12.74 0 0 0 6.233 1.588h.005c7.06 0 12.8-5.74 12.8-12.8s-5.74-12.8-12.805-12.8Zm0 23.04h-.004a10.62 10.62 0 0 1-5.412-1.48l-.388-.23-4.03 1.057 1.075-3.93-.253-.403a10.6 10.6 0 0 1-1.625-5.654c0-5.86 4.77-10.63 10.635-10.63 2.84 0 5.51 1.107 7.517 3.117a10.56 10.56 0 0 1 3.112 7.52c0 5.86-4.77 10.63-10.634 10.63Zm5.83-7.96c-.32-.16-1.89-.933-2.183-1.04-.293-.107-.507-.16-.72.16-.213.32-.826 1.04-1.013 1.253-.187.213-.373.24-.693.08-.32-.16-1.35-.498-2.57-1.586-.95-.847-1.592-1.893-1.779-2.213-.187-.32-.02-.493.14-.652.144-.143.32-.373.48-.56.16-.187.213-.32.32-.533.107-.213.053-.4-.027-.56-.08-.16-.72-1.733-.986-2.373-.26-.624-.524-.54-.72-.55l-.613-.01c-.213 0-.56.08-.853.4-.293.32-1.12 1.093-1.12 2.666 0 1.573 1.146 3.093 1.306 3.306.16.213 2.253 3.44 5.46 4.826.763.33 1.36.527 1.824.674.767.244 1.464.21 2.016.127.615-.092 1.89-.773 2.156-1.52.266-.746.266-1.386.186-1.52-.08-.133-.293-.213-.613-.373Z" />
        </svg>
        Message us if there&apos;s a mistake or change
      </a>
      </div>
     </div>

      <div
        className="vs-confirm-step relative z-[2] mx-4 -mt-4 mb-7 flex flex-col gap-3.5 rounded-[24px] bg-white p-5 text-left shadow-card-hover ring-1 ring-card-line sm:mx-10 sm:p-6"
        style={{ "--step": 2 } as React.CSSProperties}
      >
        <div className="flex items-center justify-between border-b border-hairline pb-3">
          <span className="text-[13px] text-muted">Order ref</span>
          <span className="rounded-full bg-paper px-3 py-1 text-[15px] font-bold tabular-nums text-ink">{order.ref}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted">Product</span>
          <span className="text-right text-sm font-semibold">{order.productName} ({[order.size, order.color].filter(Boolean).join(", ")})</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted">Quantity</span>
          <span className="text-sm font-semibold">{order.qty}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted">Delivery to</span>
          <span className="max-w-[220px] text-right text-sm font-semibold">{order.addr}</span>
        </div>
        <div className="flex items-center justify-between border-t border-hairline pt-3">
          <span className="text-sm font-semibold">Status</span>
          <span className="rounded-full bg-accent/10 px-3 py-1 text-[13px] font-semibold text-accent">{statusLabel[order.status] ?? order.status}</span>
        </div>
      </div>

      <div
        className="vs-confirm-step flex flex-col gap-3 sm:flex-row sm:justify-center"
        style={{ "--step": 3 } as React.CSSProperties}
      >
        <Link prefetch={false}
          href="/track-order"
          className="rounded-full bg-white px-7 py-3.5 text-[14px] font-semibold text-ink ring-1 ring-hairline-2 hover:ring-ink"
        >
          Track your orders
        </Link>
        <Link prefetch={false} href="/shop" className="rounded-full bg-ink px-7 py-3.5 text-[14px] font-semibold text-paper hover:bg-accent">
          Keep shopping
        </Link>
      </div>
    </section>
  );
}
