"use client";

import { useEffect, useRef, useState } from "react";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { useToast } from "@/components/admin/Toast";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { TableSkeleton, EmptyState, ErrorBanner } from "@/components/admin/TableChrome";
import { markAdminSectionSeen } from "@/lib/adminNotifications";
import { Pagination } from "@/components/admin/Pagination";

type AdminOrder = {
  id: string;
  ref: string;
  productSlot: string;
  productName: string;
  size: string;
  color?: string;
  qty: number;
  total: string;
  deliveryFee: number;
  name: string;
  phone: string;
  addr: string;
  note: string | null;
  status: string;
  internalNote: string | null;
  createdAt: string;
  isReturningCustomer: boolean;
};

const STATUSES = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"];

function ReturningBadge() {
  return (
    <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[.06em] text-emerald-700">
      Returning
    </span>
  );
}

// Border + text colour for the inline status select, keyed to each status.
const STATUS_SELECT_STYLE: Record<string, string> = {
  PENDING: "border-amber-300 text-amber-700 bg-amber-50",
  CONFIRMED: "border-sky-300 text-sky-700 bg-sky-50",
  SHIPPED: "border-violet-300 text-violet-700 bg-violet-50",
  DELIVERED: "border-emerald-300 text-emerald-700 bg-emerald-50",
  CANCELLED: "border-rose-300 text-rose-600 bg-rose-50",
};

// Left-edge accent colour for each table row, keyed to status.
const STATUS_ROW_ACCENT: Record<string, string> = {
  PENDING: "border-l-amber-500",
  CONFIRMED: "border-l-sky-500",
  SHIPPED: "border-l-violet-500",
  DELIVERED: "border-l-emerald-500",
  CANCELLED: "border-l-rose-500",
};

export default function OrdersManagementPage() {
  const toast = useToast();
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [filteredTotal, setFilteredTotal] = useState(0);
  const [totalReturningCustomers, setTotalReturningCustomers] = useState(0);
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({});
  const [refreshKey, setRefreshKey] = useState(0);
  const [selected, setSelected] = useState<AdminOrder | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<AdminOrder | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const pendingStatuses = useRef(new Set<string>());
  const [savingStatuses, setSavingStatuses] = useState(new Set<string>());

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({ page: String(page), q: query, status: statusFilter });
        const res = await fetch(`/api/admin/orders?${params}`, { signal: controller.signal });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || "Could not load orders");
        if (!cancelled) {
          setOrders(data.orders);
          setTotal(data.total);
          setFilteredTotal(data.filteredTotal);
          setPage(data.page);
          setTotalReturningCustomers(data.totalReturningCustomers);
          setStatusCounts(data.statusCounts);
          if (data.seenThrough) void markAdminSectionSeen("orders", data.seenThrough);
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load orders");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    const timer = setTimeout(() => { void load(); }, 250);
    return () => {
      cancelled = true;
      controller.abort();
      clearTimeout(timer);
    };
  }, [page, query, statusFilter, refreshKey]);

  useEffect(() => {
    const refresh = () => { setLoading(true); setRefreshKey((key) => key + 1); };
    window.addEventListener("admin-orders-refresh", refresh);
    return () => window.removeEventListener("admin-orders-refresh", refresh);
  }, []);

  function openOrder(o: AdminOrder) {
    setSelected(o);
    setNoteDraft(o.internalNote ?? "");
  }

  async function updateStatus(id: string, status: string) {
    const previousStatus = orders.find((order) => order.id === id)?.status;
    if (!previousStatus || previousStatus === status || pendingStatuses.current.has(id)) return;
    pendingStatuses.current.add(id);
    setSavingStatuses(new Set(pendingStatuses.current));
    setOrders((list) => list.map((o) => (o.id === id ? { ...o, status } : o)));
    if (selected?.id === id) setSelected((s) => (s ? { ...s, status } : s));
    setStatusCounts((counts) => ({
      ...counts,
      [previousStatus]: Math.max(0, (counts[previousStatus] ?? 0) - 1),
      [status]: (counts[status] ?? 0) + 1,
    }));
    try {
      const res = await fetch(`/api/admin/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error();
    } catch {
      // Revert only this order, preserving other edits that finished meanwhile.
      setOrders((list) => list.map((order) => order.id === id ? { ...order, status: previousStatus } : order));
      setSelected((order) => order?.id === id ? { ...order, status: previousStatus } : order);
      setStatusCounts((counts) => ({
        ...counts,
        [status]: Math.max(0, (counts[status] ?? 0) - 1),
        [previousStatus]: (counts[previousStatus] ?? 0) + 1,
      }));
      toast.push("error", "Could not update order status");
    } finally {
      pendingStatuses.current.delete(id);
      setSavingStatuses(new Set(pendingStatuses.current));
    }
  }

  async function saveNote(id: string) {
    setSavingNote(true);
    const prev = orders;
    setOrders((list) => list.map((o) => (o.id === id ? { ...o, internalNote: noteDraft } : o)));
    if (selected?.id === id) setSelected((s) => (s ? { ...s, internalNote: noteDraft } : s));
    try {
      const res = await fetch(`/api/admin/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ internalNote: noteDraft }),
      });
      if (!res.ok) throw new Error();
      toast.push("success", "Note saved");
    } catch {
      setOrders(prev);
      toast.push("error", "Could not save note");
    } finally {
      setSavingNote(false);
    }
  }

  async function deleteOrder(id: string) {
    const prev = orders;
    setOrders((list) => list.filter((o) => o.id !== id));
    setSelected(null);
    try {
      const res = await fetch(`/api/admin/orders/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      toast.push("success", "Order deleted");
      setRefreshKey((key) => key + 1);
    } catch {
      setOrders(prev);
      toast.push("error", "Could not delete order");
    }
  }

  return (
    <div className="p-4 sm:p-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="m-0 font-display text-3xl font-extrabold uppercase tracking-[.01em] text-[#0c2747]">Orders<span className="bn-title">অর্ডার</span></h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#6b7689]">
            <span>{total} total orders</span>
            <span className="text-emerald-700" title="Unique phone numbers with two or more orders, across all statuses">
              {totalReturningCustomers} total returning customers
            </span>
          </div>
          {total > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {STATUSES.filter((s) => statusCounts[s]).map((s) => {
                const active = statusFilter === s;
                return (
                  <button
                    key={s}
                    onClick={() => { setLoading(true); setStatusFilter(active ? "ALL" : s); setPage(1); }}
                    className={`rounded-full border px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[.08em] transition-colors ${
                      STATUS_SELECT_STYLE[s] ?? "border-[#e3e8ef] text-[#4e5768]"
                    } ${active ? "ring-1 ring-[#9aa4b4]" : "opacity-80 hover:opacity-100"}`}
                  >
                    {statusCounts[s]} {s.toLowerCase()}
                  </button>
                );
              })}
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={() => window.dispatchEvent(new Event("admin-orders-refresh"))} className="rounded-lg border border-[#D4D4D8] px-4 py-2.5 text-sm font-semibold text-[#33405a] hover:bg-[#f1f4f8]">Refresh</button>
          <input
            value={query}
            onChange={(e) => { setLoading(true); setQuery(e.target.value); setPage(1); }}
            placeholder="Search ref, name, phone, product…"
            className="w-full sm:w-64 rounded-lg border border-[#e3e8ef] bg-white px-3.5 py-2.5 text-sm text-[#0c2747] outline-none placeholder:text-[#9aa4b4] focus:border-accent"
          />
          <select
            value={statusFilter}
            aria-label="Order status filter"
            onChange={(e) => { setLoading(true); setStatusFilter(e.target.value); setPage(1); }}
            className="rounded-lg border border-[#e3e8ef] bg-white px-3.5 py-2.5 text-sm text-[#0c2747] outline-none focus:border-accent"
          >
            <option value="ALL">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <a
            href={filteredTotal > 0 ? `/api/admin/orders/export?${new URLSearchParams({ q: query, status: statusFilter })}` : undefined}
            aria-disabled={filteredTotal === 0}
            className="flex items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-4 py-2.5 text-sm font-bold uppercase tracking-[.1em] text-sky-800 hover:bg-sky-100 aria-disabled:pointer-events-none aria-disabled:opacity-40"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 3v12M7 10l5 5 5-5M4 21h16" />
            </svg>
            Export CSV
          </a>
        </div>
      </div>

      {error && <ErrorBanner message={error} />}

      <div className="rounded-2xl border border-[#e3e8ef] bg-white">
        {loading ? (
          <TableSkeleton rows={6} cols={7} />
        ) : orders.length === 0 ? (
          <EmptyState
            title={total === 0 ? "No orders yet" : "No orders match your search"}
            description={total === 0 ? "Orders placed on the storefront will show up here." : "Try a different search or filter."}
            icon={
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M4 7h16l-1.4 13H5.4L4 7Z" />
                <path d="M9 7V5.5a3 3 0 0 1 6 0V7" />
              </svg>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-[.1em] text-[#6b7689]">
                  <th className="px-5 py-3 font-semibold">Ref</th>
                  <th className="px-5 py-3 font-semibold">Customer</th>
                  <th className="px-5 py-3 font-semibold">Product</th>
                  <th className="px-5 py-3 font-semibold">Qty</th>
                  <th className="px-5 py-3 font-semibold">Total</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Placed</th>
                  <th className="px-5 py-3 font-semibold"></th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr
                    key={o.id}
                    className={`cursor-pointer border-t border-l-[3px] border-[#e3e8ef] hover:bg-[#f1f4f8] ${
                      STATUS_ROW_ACCENT[o.status] ?? "border-l-transparent"
                    }`}
                    onClick={() => openOrder(o)}
                  >
                    <td className="px-5 py-3.5 font-semibold text-accent">
                      {o.ref}
                      {o.internalNote && (
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="ml-1.5 inline-block align-middle text-[#9aa4b4]">
                          <path d="M4 4h16v12H8l-4 4V4Z" />
                        </svg>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-[#33405a]">
                      <div className="flex flex-wrap items-center gap-2">
                        <span>{o.name}</span>
                        {o.isReturningCustomer && <ReturningBadge />}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-[#4e5768]">{o.productName} ({o.size})</td>
                    <td className="px-5 py-3.5 text-[#4e5768]">{o.qty}</td>
                    <td className="px-5 py-3.5">
                      <span className="font-semibold text-[#0c2747]">{o.total}</span>
                      <span className="ml-1.5 text-[10.5px] font-semibold text-[#9aa4b4]">
                        {o.deliveryFee > 0 ? `+${o.deliveryFee}` : "free ship"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5" onClick={(e) => e.stopPropagation()}>
                      <select
                        value={o.status}
                        aria-label={`Status for ${o.ref}`}
                        disabled={savingStatuses.has(o.id)}
                        onChange={(e) => updateStatus(o.id, e.target.value)}
                        className={`rounded-md border px-2 py-1 text-xs font-bold uppercase tracking-[.06em] outline-none transition-colors focus:border-accent ${
                          STATUS_SELECT_STYLE[o.status] ?? "border-[#e3e8ef] bg-[#f1f4f8] text-[#0c2747]"
                        }`}
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s} className="bg-[#f1f4f8] text-[#0c2747]">
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-5 py-3.5 text-[#6b7689]">{new Date(o.createdAt).toLocaleDateString()}</td>
                    <td className="px-5 py-3.5">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setConfirmDelete(o);
                        }}
                        className="rounded-md border-none bg-transparent px-2 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Pagination page={page} total={filteredTotal} loading={loading} onPageChange={(next) => { setLoading(true); setPage(next); }} />

      {selected && (
        <div className="fixed inset-0 z-90 flex items-center justify-end bg-black/60" onClick={() => setSelected(null)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="h-full w-full max-w-[420px] overflow-y-auto border-l border-[#e3e8ef] bg-white p-6"
          >
            <div className="mb-5 flex items-center justify-between">
              <span className="text-lg font-bold text-[#0c2747]">{selected.ref}</span>
              <button onClick={() => setSelected(null)} className="border-none bg-none text-2xl leading-none text-[#6b7689]" aria-label="Close">
                ×
              </button>
            </div>
            <div className="mb-5"><StatusBadge status={selected.status} /></div>
            <div className="flex flex-col gap-4 text-sm">
              <div>
                <div className="mb-1 text-[10.5px] font-bold uppercase tracking-[.16em] text-[#6b7689]">Product</div>
                <div className="text-[#0c2747]">{selected.productName}</div>
                <div className="text-[#6b7689]">
                  Size {selected.size}{selected.color ? ` · ${selected.color}` : ""} · Qty {selected.qty} · {selected.total}
                  {selected.deliveryFee > 0 && ` + Tk ${selected.deliveryFee} delivery`}
                </div>
              </div>
              <div>
                <div className="mb-1 text-[10.5px] font-bold uppercase tracking-[.16em] text-[#6b7689]">Customer</div>
                <div className="flex flex-wrap items-center gap-2 text-[#0c2747]">
                  <span>{selected.name}</span>
                  {selected.isReturningCustomer && <ReturningBadge />}
                </div>
                <div className="text-[#6b7689]">{selected.phone}</div>
              </div>
              <div>
                <div className="mb-1 text-[10.5px] font-bold uppercase tracking-[.16em] text-[#6b7689]">Delivery address</div>
                <div className="text-[#4e5768]">{selected.addr}</div>
              </div>
              {selected.note && (
                <div>
                  <div className="mb-1 text-[10.5px] font-bold uppercase tracking-[.16em] text-[#6b7689]">
                    Customer&apos;s special note
                  </div>
                  <div className="text-[#4e5768]">{selected.note}</div>
                </div>
              )}
              <div>
                <div className="mb-1 text-[10.5px] font-bold uppercase tracking-[.16em] text-[#6b7689]">Placed</div>
                <div className="text-[#4e5768]">{new Date(selected.createdAt).toLocaleString()}</div>
              </div>
              <div>
                <div className="mb-2 text-[10.5px] font-bold uppercase tracking-[.16em] text-[#6b7689]">Update status</div>
                <div className="flex flex-wrap gap-2">
                  {STATUSES.map((s) => (
                    <button
                      key={s}
                      disabled={savingStatuses.has(selected.id)}
                      onClick={() => updateStatus(selected.id, s)}
                      className="rounded-full border border-[#e3e8ef] px-3 py-1.5 text-[11px] font-bold uppercase tracking-[.08em] text-[#4e5768] hover:border-accent hover:text-accent"
                      style={selected.status === s ? { borderColor: "#ff0000", color: "#ff0000" } : undefined}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="mb-2 text-[10.5px] font-bold uppercase tracking-[.16em] text-[#6b7689]">Internal note</div>
                <textarea
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="e.g. Called customer, confirmed address…"
                  rows={3}
                  maxLength={2000}
                  className="w-full resize-none rounded-lg border border-[#e3e8ef] bg-white px-3.5 py-2.5 text-sm text-[#0c2747] outline-none focus:border-accent"
                />
                <button
                  onClick={() => saveNote(selected.id)}
                  disabled={savingNote || noteDraft === (selected.internalNote ?? "")}
                  className="mt-2 rounded-lg border border-[#D4D4D8] px-4 py-2 text-xs font-bold uppercase tracking-[.12em] text-[#33405a] hover:bg-[#f1f4f8] disabled:opacity-40"
                >
                  {savingNote ? "Saving…" : "Save note"}
                </button>
              </div>
              <button
                onClick={() => setConfirmDelete(selected)}
                className="mt-2 rounded-lg border border-rose-300 px-4 py-3 text-xs font-bold uppercase tracking-[.14em] text-rose-600 hover:bg-rose-50"
              >
                Delete order
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!confirmDelete}
        title={`Delete order ${confirmDelete?.ref ?? ""}?`}
        description="This will permanently remove the order. This can't be undone."
        confirmLabel="Delete"
        danger
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (confirmDelete) deleteOrder(confirmDelete.id);
          setConfirmDelete(null);
        }}
      />
    </div>
  );
}
