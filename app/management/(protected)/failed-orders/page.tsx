"use client";

import { useCallback, useEffect, useState } from "react";
import type { IncompleteItem } from "@/lib/incompleteOrders";
import { markAdminSectionSeen } from "@/lib/adminNotifications";
import { ErrorBanner, EmptyState, TableSkeleton } from "@/components/admin/TableChrome";
import { useToast } from "@/components/admin/Toast";

type Entry = {
  id: string; phone: string; name: string; addr: string; note: string;
  source: string; items: IncompleteItem[]; status: string; internalNote: string;
  createdAt: string; updatedAt: string;
};
const statusLabels: Record<string, string> = { OPEN: "Needs follow-up", CONTACTED: "Contacted", DISMISSED: "Dismissed", CONVERTED: "Completed" };

export default function FailedOrdersPage() {
  const toast = useToast();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [total, setTotal] = useState(0);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("ACTIVE");
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Entry | null>(null);
  const [saving, setSaving] = useState(false);
  const reload = useCallback(() => setRefresh((n) => n + 1), []);

  useEffect(() => {
    const timer = setInterval(() => { if (document.visibilityState === "visible") reload(); }, 60000);
    return () => clearInterval(timer);
  }, [reload]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({ q: query, status, page: String(page) });
        const res = await fetch(`/api/admin/failed-orders?${params}`, { signal: controller.signal });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load incomplete orders");
        if (controller.signal.aborted) return;
        setEntries(data.entries);
        setTotal(data.total);
        void markAdminSectionSeen("failed-orders", data.seenThrough);
      } catch (err) {
        if (!controller.signal.aborted) setError(err instanceof Error ? err.message : "Could not load incomplete orders");
      } finally { if (!controller.signal.aborted) setLoading(false); }
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, status, page, refresh]);

  async function save() {
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/failed-orders", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: selected.id, status: selected.status, internalNote: selected.internalNote }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save follow-up");
      setSelected(null);
      reload();
      window.dispatchEvent(new Event("admin-notifications-changed"));
      toast.push("success", "Follow-up saved");
    } catch (err) { toast.push("error", err instanceof Error ? err.message : "Could not save follow-up"); }
    finally { setSaving(false); }
  }

  return (
    <div className="p-4 sm:p-8">
      <h1 className="font-display text-3xl font-extrabold uppercase text-[#0c2747]">Failed Order Tracking<span className="bn-title">অসম্পূর্ণ অর্ডার</span></h1>
      <p className="mt-1 text-sm text-[#6b7689]">{total} {status === "ACTIVE" ? "incomplete checkouts to follow up" : "matching checkouts"}</p>
      <p className="mt-2 max-w-2xl text-sm text-[#6b7689]">Saved when a valid 11-digit phone number is entered. A customer may still be filling out the form. Completed checkouts leave the follow-up list automatically.</p>
      <div className="my-6 flex flex-wrap gap-3">
        <input aria-label="Search incomplete orders" placeholder="Search phone or name…" value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} className="w-full rounded-lg border border-[#e3e8ef] bg-white px-3.5 py-2.5 text-sm sm:w-64" />
        <select aria-label="Follow-up status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="rounded-lg border border-[#e3e8ef] bg-white px-3.5 py-2.5 text-sm">
          <option value="ACTIVE">Active follow-ups</option>
          {Object.entries(statusLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
        <button onClick={reload} className="rounded-lg border border-[#D4D4D8] px-4 py-2 text-sm font-semibold">Refresh</button>
      </div>
      {error && <ErrorBanner message={error} />}
      <div className="overflow-x-auto rounded-2xl border border-[#e3e8ef] bg-white">
        {loading ? <TableSkeleton rows={5} cols={5} /> : !entries.length ? <EmptyState title="No incomplete orders found" description="Phone numbers and partial order details will appear here." /> : (
          <table className="w-full min-w-[800px] text-left text-sm">
            <thead className="text-[11px] uppercase tracking-[.1em] text-[#6b7689]"><tr>{["Customer", "Phone", "Products", "Status", "Last activity"].map((label) => <th key={label} className="px-5 py-3 font-semibold">{label}</th>)}</tr></thead>
            <tbody>{entries.map((entry) => (
              <tr key={entry.id} className="border-t border-[#e3e8ef] hover:bg-[#f7f9fc]">
                <td className="px-5 py-3.5"><button onClick={() => setSelected(entry)} className="text-left font-semibold text-accent underline-offset-4 hover:underline">{entry.name || "Name not provided"}</button><div className="mt-1 text-xs text-[#6b7689]">{entry.source}</div></td>
                <td className="px-5 py-3.5"><a href={`tel:${entry.phone}`} className="font-medium underline underline-offset-4">{entry.phone}</a></td>
                <td className="max-w-80 px-5 py-3.5">{entry.items.map((item, i) => <div key={i}>{item.productName} · {item.size || "Size not selected"} · Qty {item.qty}</div>)}</td>
                <td className="px-5 py-3.5"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${entry.status === "OPEN" ? "bg-amber-50 text-amber-700" : "bg-[#f1f4f8] text-[#4e5768]"}`}>{statusLabels[entry.status]}</span></td>
                <td className="px-5 py-3.5 text-[#6b7689]">{new Date(entry.updatedAt).toLocaleString()}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>
      {total > 50 && <div className="mt-4 flex items-center gap-4 text-sm"><button disabled={page <= 1} onClick={() => setPage((n) => n - 1)} className="rounded border px-3 py-2 disabled:opacity-40">Previous</button><span>Page {page} of {Math.ceil(total / 50)}</span><button disabled={page * 50 >= total} onClick={() => setPage((n) => n + 1)} className="rounded border px-3 py-2 disabled:opacity-40">Next</button></div>}
      {selected && (
        <div className="fixed inset-0 z-90 flex justify-end bg-black/60" onClick={() => setSelected(null)}>
          <div role="dialog" aria-modal="true" aria-label="Incomplete order follow-up" className="h-full w-full max-w-md overflow-y-auto bg-white p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between"><h2 className="text-lg font-bold">Follow-up details</h2><button aria-label="Close follow-up" onClick={() => setSelected(null)} className="p-2 text-xl">×</button></div>
            <div className="mt-5 space-y-3 text-sm">
              <p className="font-semibold">{selected.name || "Name not provided"}</p>
              <p><a href={`tel:${selected.phone}`} className="text-accent underline">{selected.phone}</a></p>
              <p className="whitespace-pre-wrap">{selected.addr || "Address not provided"}</p>
              {selected.note && <p>Customer note: {selected.note}</p>}
              {selected.items.map((item, i) => <p key={i}>{item.productName} · {item.size || "Size not selected"} · Qty {item.qty}</p>)}
              <p className="text-xs text-[#6b7689]">First saved: {new Date(selected.createdAt).toLocaleString()}</p>
              <label className="block font-semibold">Status<select aria-label="Status" disabled={selected.status === "CONVERTED"} value={selected.status} onChange={(e) => setSelected({ ...selected, status: e.target.value })} className="mt-2 block w-full rounded-lg border p-2.5">{Object.entries(statusLabels).map(([key, label]) => <option key={key} value={key} disabled={key === "CONVERTED"}>{label}</option>)}</select></label>
              <label className="block font-semibold">Internal note<textarea disabled={selected.status === "CONVERTED"} value={selected.internalNote} maxLength={2000} onChange={(e) => setSelected({ ...selected, internalNote: e.target.value })} rows={4} placeholder="Call outcome, follow-up time…" className="mt-2 block w-full rounded-lg border p-3 font-normal" /></label>
              <button onClick={save} disabled={saving || selected.status === "CONVERTED"} className="w-full rounded-lg bg-accent px-4 py-3 font-semibold text-white disabled:opacity-40">{saving ? "Saving…" : "Save follow-up"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
