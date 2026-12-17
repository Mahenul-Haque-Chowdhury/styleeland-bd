"use client";

import { useState } from "react";
import { PageHeader } from "@/components/PageHeader";

type TrackedOrder = {
  ref: string;
  productName: string;
  size: string;
  color?: string;
  qty: number;
  total: string;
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

export default function TrackOrderPage() {
  const [phone, setPhone] = useState("");
  const [orders, setOrders] = useState<TrackedOrder[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 11) {
      setError("Enter a valid 11-digit mobile number.");
      setOrders(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/orders/track?phone=${digits}`);
      if (!res.ok) throw new Error("Lookup failed");
      const data = await res.json();
      setOrders(data.orders);
    } catch {
      setError("Something went wrong looking up your orders. Please try again.");
      setOrders(null);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="vs-fade-in mx-auto max-w-[760px] px-4 pb-16 pt-6 sm:px-5 sm:pt-8">
      <PageHeader eyebrow="Order status" title="Track your order" />
      <p className="mb-7 text-sm leading-relaxed text-muted">
        Enter the mobile number you used at checkout to see all your orders and their delivery status.
      </p>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5 sm:flex-row">
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="01XXXXXXXXX"
          className="min-w-0 flex-1 border border-hairline-2 bg-white px-4 py-3 text-sm text-ink outline-none focus:border-ink"
        />
        <button
          type="submit"
          disabled={loading}
          className="whitespace-nowrap bg-ink px-6 py-3 text-xs font-bold uppercase tracking-[.16em] text-paper hover:bg-accent disabled:opacity-60"
        >
          {loading ? "Searching…" : "Track orders"}
        </button>
      </form>

      {error && <p className="mt-5 text-sm text-accent">{error}</p>}

      {orders && orders.length === 0 && (
        <p className="mt-5 text-sm text-muted">No orders found for this number.</p>
      )}

      {orders && orders.length > 0 && (
        <div className="vs-fade-in mt-7 flex flex-col gap-3.5">
          {orders.map((o) => (
            <div key={o.ref} className="animate-vs-rise-slow flex flex-col gap-2 border border-hairline bg-white p-4.5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-bold uppercase tracking-[.16em] text-accent">{o.ref}</span>
                <span className="text-xs font-semibold uppercase tracking-[.14em] text-muted">
                  {statusLabel[o.status] ?? o.status}
                </span>
              </div>
              <div className="text-sm font-semibold text-ink">{o.productName}</div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted">
                <span>Size {o.size}</span>
                {o.color && <span>{o.color}</span>}
                <span>Qty {o.qty}</span>
                <span className="font-semibold text-ink">{o.total}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
