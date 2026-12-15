"use client";

import { useEffect, useState } from "react";
import { formatTk } from "@/lib/products";
import { TableSkeleton, EmptyState, ErrorBanner } from "@/components/admin/TableChrome";
import { Pagination } from "@/components/admin/Pagination";

type Customer = {
  phone: string;
  name: string;
  addr: string;
  orders: number;
  spent: number;
  lastOrder: string;
};

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [filteredTotal, setFilteredTotal] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({ page: String(page), q: query });
        const res = await fetch(`/api/admin/customers?${params}`, { signal: controller.signal });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || "Could not load customers");
        if (controller.signal.aborted) return;
        setCustomers(data.customers);
        setTotal(data.total);
        setFilteredTotal(data.filteredTotal);
        setPage(data.page);
      } catch (err) {
        if (!controller.signal.aborted) setError(err instanceof Error ? err.message : "Could not load customers");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [page, query]);

  return (
    <div className="p-4 sm:p-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="m-0 font-display text-3xl font-extrabold uppercase tracking-[.01em] text-[#0c2747]">Customers<span className="bn-title">কাস্টমার</span></h1>
          <p className="mt-1 text-sm text-[#6b7689]">{total} unique customers, from order history</p>
        </div>
        <input
          value={query}
          onChange={(e) => { setLoading(true); setQuery(e.target.value); setPage(1); }}
          placeholder="Search name or phone…"
          className="w-full sm:w-64 rounded-lg border border-[#e3e8ef] bg-white px-3.5 py-2.5 text-sm text-[#0c2747] outline-none placeholder:text-[#9aa4b4] focus:border-accent"
        />
      </div>

      {error && <ErrorBanner message={error} />}

      <div className="rounded-2xl border border-[#e3e8ef] bg-white">
        {loading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : customers.length === 0 ? (
          <EmptyState
            title={total === 0 ? "No customers yet" : "No customers match your search"}
            description={total === 0 ? "Customers appear here once orders come in." : "Try a different name or phone number."}
            icon={
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 20c1.6-3.6 4.2-5.4 8-5.4s6.4 1.8 8 5.4" />
              </svg>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-[.1em] text-[#6b7689]">
                  <th className="px-5 py-3 font-semibold">Name</th>
                  <th className="px-5 py-3 font-semibold">Phone</th>
                  <th className="px-5 py-3 font-semibold">Address</th>
                  <th className="px-5 py-3 font-semibold">Orders</th>
                  <th className="px-5 py-3 font-semibold">Total spent</th>
                  <th className="px-5 py-3 font-semibold">Last order</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.phone} className="border-t border-[#e3e8ef] hover:bg-[#f1f4f8]">
                    <td className="px-5 py-3.5 font-semibold text-[#0c2747]">{c.name}</td>
                    <td className="px-5 py-3.5 text-[#4e5768]">{c.phone}</td>
                    <td className="max-w-70 truncate px-5 py-3.5 text-[#6b7689]">{c.addr}</td>
                    <td className="px-5 py-3.5 text-[#4e5768]">{c.orders}</td>
                    <td className="px-5 py-3.5 font-semibold text-accent">{formatTk(c.spent)}</td>
                    <td className="px-5 py-3.5 text-[#6b7689]">{new Date(c.lastOrder).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <Pagination page={page} total={filteredTotal} loading={loading} onPageChange={(next) => { setLoading(true); setPage(next); }} />
    </div>
  );
}
