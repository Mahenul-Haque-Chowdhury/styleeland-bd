"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { useToast } from "@/components/admin/Toast";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { TableSkeleton, EmptyState, ErrorBanner } from "@/components/admin/TableChrome";

type AdminProduct = {
  id: string;
  slot: string;
  group: string | null;
  cat: string;
  name: string;
  price: string;
  was: string;
  off: string;
  sizes: string[];
  image: string | null;
  active: boolean;
  sortOrder: number;
  freeDelivery: boolean;
  countdownStrip: boolean;
};

const PAGE_SIZE = 24;
type SortKey = "name" | "cat" | "group" | "price" | "status";
type SortDir = "asc" | "desc";

function csvEscape(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

function downloadCsv(filename: string, rows: string[][]) {
  const csv = rows.map((row) => row.map(csvEscape).join(",")).join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function ProductsPage() {
  const toast = useToast();
  const router = useRouter();
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState("ALL");
  const [groupFilter, setGroupFilter] = useState("ALL");
  const [visibilityFilter, setVisibilityFilter] = useState<"ALL" | "ACTIVE" | "HIDDEN">("ALL");

  const [sortKey, setSortKey] = useState<SortKey | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [groupByCategory, setGroupByCategory] = useState(true);
  const [page, setPage] = useState(1);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmDelete, setConfirmDelete] = useState<{ ids: string[]; label: string } | null>(null);
  const [priceEditId, setPriceEditId] = useState<string | null>(null);
  const [priceEditValue, setPriceEditValue] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setError(null);
      try {
        const res = await fetch("/api/admin/products");
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || "Could not load products");
        if (!cancelled) setProducts(data.products);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load products");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const categories = useMemo(() => {
    const set = new Set(products.map((p) => p.cat).filter(Boolean));
    return Array.from(set).sort();
  }, [products]);

  const groups = useMemo(() => {
    const set = new Set(products.map((p) => p.group).filter((g): g is string => !!g));
    return Array.from(set).sort();
  }, [products]);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      if (catFilter !== "ALL" && p.cat !== catFilter) return false;
      if (groupFilter === "NONE" && p.group) return false;
      if (groupFilter !== "ALL" && groupFilter !== "NONE" && p.group !== groupFilter) return false;
      if (visibilityFilter === "ACTIVE" && !p.active) return false;
      if (visibilityFilter === "HIDDEN" && p.active) return false;
      if (!query.trim()) return true;
      const q = query.toLowerCase();
      return p.name.toLowerCase().includes(q) || p.slot.toLowerCase().includes(q) || p.cat.toLowerCase().includes(q);
    });
  }, [products, query, catFilter, groupFilter, visibilityFilter]);

  const sorted = useMemo(() => {
    if (!sortKey) return filtered;
    const list = [...filtered];
    const dir = sortDir === "asc" ? 1 : -1;
    list.sort((a, b) => {
      switch (sortKey) {
        case "name":
          return a.name.localeCompare(b.name) * dir;
        case "cat":
          return a.cat.localeCompare(b.cat) * dir;
        case "group":
          return (a.group ?? "").localeCompare(b.group ?? "") * dir;
        case "price":
          return (parseInt(a.price.replace(/\D/g, ""), 10) - parseInt(b.price.replace(/\D/g, ""), 10)) * dir;
        case "status":
          return (Number(a.active) - Number(b.active)) * dir;
        default:
          return 0;
      }
    });
    return list;
  }, [filtered, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const pageClamped = Math.min(page, totalPages);
  const paged = useMemo(() => {
    const start = (pageClamped - 1) * PAGE_SIZE;
    return sorted.slice(start, start + PAGE_SIZE);
  }, [sorted, pageClamped]);

  const groupedByCategory = useMemo(() => {
    if (!groupByCategory || sortKey) return null;
    const map = new Map<string, AdminProduct[]>();
    for (const p of paged) {
      const key = p.cat || "Uncategorized";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(p);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [paged, groupByCategory, sortKey]);

  const allFilteredSelected = paged.length > 0 && paged.every((p) => selectedIds.has(p.id));

  function toggleSelectAll() {
    setSelectedIds((prev) => {
      if (allFilteredSelected) {
        const next = new Set(prev);
        paged.forEach((p) => next.delete(p.id));
        return next;
      }
      const next = new Set(prev);
      paged.forEach((p) => next.add(p.id));
      return next;
    });
  }

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  async function deleteMany(ids: string[]) {
    const prev = products;
    setProducts((list) => list.filter((p) => !ids.includes(p.id)));
    setSelectedIds((s) => {
      const next = new Set(s);
      ids.forEach((id) => next.delete(id));
      return next;
    });
    try {
      const results = await Promise.all(ids.map((id) => fetch(`/api/admin/products/${id}`, { method: "DELETE" })));
      const failed = results.some((r) => !r.ok);
      if (failed) {
        setProducts(prev);
        toast.push("error", "Some products could not be deleted");
      } else {
        toast.push("success", ids.length === 1 ? "Product deleted" : `${ids.length} products deleted`);
      }
    } catch {
      setProducts(prev);
      toast.push("error", "Delete failed");
    }
  }

  async function setActiveMany(ids: string[], active: boolean) {
    const prev = products;
    setProducts((list) => list.map((p) => (ids.includes(p.id) ? { ...p, active } : p)));
    try {
      const results = await Promise.all(
        ids.map((id) =>
          fetch(`/api/admin/products/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ active }),
          })
        )
      );
      if (results.some((r) => !r.ok)) {
        setProducts(prev);
        toast.push("error", "Could not update some products");
      } else {
        toast.push("success", `${ids.length === 1 ? "Product" : ids.length + " products"} ${active ? "activated" : "hidden"}`);
      }
    } catch {
      setProducts(prev);
      toast.push("error", "Update failed");
    }
  }

  async function toggleActiveOne(p: AdminProduct) {
    const prev = products;
    const nextActive = !p.active;
    setProducts((list) => list.map((x) => (x.id === p.id ? { ...x, active: nextActive } : x)));
    try {
      const res = await fetch(`/api/admin/products/${p.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: nextActive }),
      });
      if (!res.ok) throw new Error();
    } catch {
      setProducts(prev);
      toast.push("error", "Could not update status");
    }
  }

  // Inline toggle for the per-product free-delivery / countdown-strip flags,
  // mirroring `toggleActiveOne`: optimistic update, roll back on failure.
  async function toggleFlagOne(p: AdminProduct, flag: "freeDelivery" | "countdownStrip") {
    const prev = products;
    const next = !p[flag];
    setProducts((list) => list.map((x) => (x.id === p.id ? { ...x, [flag]: next } : x)));
    try {
      const res = await fetch(`/api/admin/products/${p.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [flag]: next }),
      });
      if (!res.ok) throw new Error();
    } catch {
      setProducts(prev);
      toast.push("error", "Could not update product");
    }
  }

  async function handleCopyLink(slot: string) {
    const url = `${window.location.origin}/product/${slot}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.push("success", "Product link copied");
    } catch {
      toast.push("error", "Could not copy link");
    }
  }

  function startPriceEdit(p: AdminProduct) {
    setPriceEditId(p.id);
    setPriceEditValue(p.price);
  }

  async function savePriceEdit(id: string) {
    const value = priceEditValue.trim();
    if (!value) {
      setPriceEditId(null);
      return;
    }
    const prev = products;
    setProducts((list) => list.map((p) => (p.id === id ? { ...p, price: value } : p)));
    setPriceEditId(null);
    try {
      const res = await fetch(`/api/admin/products/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ price: value }),
      });
      if (!res.ok) throw new Error();
      toast.push("success", "Price updated");
    } catch {
      setProducts(prev);
      toast.push("error", "Could not update price");
    }
  }

  function exportCsv() {
    const header = ["Slot", "Name", "Category", "Group", "Price", "Was", "Off", "Sizes", "Active", "Free delivery", "Countdown strip"];
    const rows = sorted.map((p) => [
      p.slot,
      p.name,
      p.cat,
      p.group ?? "",
      p.price,
      p.was,
      p.off,
      p.sizes.join("; "),
      p.active ? "Yes" : "No",
      p.freeDelivery ? "Yes" : "No",
      p.countdownStrip ? "Yes" : "No",
    ]);
    downloadCsv(`products-${new Date().toISOString().slice(0, 10)}.csv`, [header, ...rows]);
    toast.push("success", `Exported ${rows.length} product${rows.length === 1 ? "" : "s"}`);
  }

  const selectedCount = selectedIds.size;

  return (
    <div className="p-4 sm:p-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="m-0 font-display text-3xl font-extrabold uppercase tracking-[.01em] text-[#0c2747]">Products<span className="bn-title">প্রোডাক্ট</span></h1>
          <p className="mt-1 text-sm text-[#6b7689]">
            {products.length} product{products.length === 1 ? "" : "s"}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={exportCsv}
            disabled={sorted.length === 0}
            className="flex items-center gap-2 rounded-lg border border-[#D4D4D8] px-4 py-2.5 text-sm font-bold uppercase tracking-[.1em] text-[#33405a] hover:bg-[#f1f4f8] disabled:opacity-40"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 3v12M7 10l5 5 5-5M4 21h16" />
            </svg>
            Export CSV
          </button>
          <Link
            href="/management/products/new"
            className="flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-bold uppercase tracking-[.1em] text-[#0c2747] hover:bg-accent/85"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M12 5v14M5 12h14" />
            </svg>
            Add product
          </Link>
        </div>
      </div>

      {error && <ErrorBanner message={error} />}

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search name, slot, category…"
          className="w-full sm:w-64 rounded-lg border border-[#e3e8ef] bg-white px-3.5 py-2.5 text-sm text-[#0c2747] outline-none placeholder:text-[#9aa4b4] focus:border-accent"
        />
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="rounded-lg border border-[#e3e8ef] bg-white px-3.5 py-2.5 text-sm text-[#0c2747] outline-none focus:border-accent"
        >
          <option value="ALL">All categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          value={groupFilter}
          onChange={(e) => setGroupFilter(e.target.value)}
          className="rounded-lg border border-[#e3e8ef] bg-white px-3.5 py-2.5 text-sm text-[#0c2747] outline-none focus:border-accent"
        >
          <option value="ALL">All groups</option>
          <option value="NONE">No group</option>
          {groups.map((g) => (
            <option key={g} value={g}>{g}</option>
          ))}
        </select>
        <select
          value={visibilityFilter}
          onChange={(e) => setVisibilityFilter(e.target.value as typeof visibilityFilter)}
          className="rounded-lg border border-[#e3e8ef] bg-white px-3.5 py-2.5 text-sm text-[#0c2747] outline-none focus:border-accent"
        >
          <option value="ALL">All visibility</option>
          <option value="ACTIVE">Active only</option>
          <option value="HIDDEN">Hidden only</option>
        </select>
        <label className="flex items-center gap-2 text-xs font-semibold text-[#4e5768]">
          <input
            type="checkbox"
            checked={groupByCategory}
            onChange={(e) => setGroupByCategory(e.target.checked)}
            disabled={!!sortKey}
            className="h-4 w-4 accent-accent disabled:opacity-40"
          />
          Group by category
        </label>
        {(query || catFilter !== "ALL" || groupFilter !== "ALL" || visibilityFilter !== "ALL" || sortKey) && (
          <button
            onClick={() => {
              setQuery("");
              setCatFilter("ALL");
              setGroupFilter("ALL");
              setVisibilityFilter("ALL");
              setSortKey(null);
            }}
            className="text-xs font-semibold text-[#6b7689] hover:text-[#4e5768]"
          >
            Clear filters
          </button>
        )}
      </div>

      {selectedCount > 0 && (
        <div className="mb-4 flex items-center gap-3 rounded-lg border border-accent/30 bg-accent/10 px-4 py-3">
          <span className="text-sm font-semibold text-[#0c2747]">{selectedCount} selected</span>
          <div className="ml-auto flex gap-2">
            <button
              onClick={() => setActiveMany(Array.from(selectedIds), true)}
              className="rounded-md border border-[#D4D4D8] px-3 py-1.5 text-xs font-bold uppercase tracking-[.08em] text-[#33405a] hover:bg-[#f1f4f8]"
            >
              Activate
            </button>
            <button
              onClick={() => setActiveMany(Array.from(selectedIds), false)}
              className="rounded-md border border-[#D4D4D8] px-3 py-1.5 text-xs font-bold uppercase tracking-[.08em] text-[#33405a] hover:bg-[#f1f4f8]"
            >
              Hide
            </button>
            <button
              onClick={() =>
                setConfirmDelete({ ids: Array.from(selectedIds), label: `${selectedCount} product${selectedCount === 1 ? "" : "s"}` })
              }
              className="rounded-md border border-rose-300 px-3 py-1.5 text-xs font-bold uppercase tracking-[.08em] text-rose-600 hover:bg-rose-50"
            >
              Delete
            </button>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-[#e3e8ef] bg-white">
        {loading ? (
          <TableSkeleton rows={6} cols={8} />
        ) : sorted.length === 0 ? (
          <EmptyState
            title={products.length === 0 ? "No products yet" : "No products match your filters"}
            description={products.length === 0 ? "Add your first product to get started." : "Try adjusting your search or filters."}
            icon={
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M4 7l8-4 8 4v10l-8 4-8-4V7Z" />
              </svg>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] border-collapse text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-[.1em] text-[#6b7689]">
                  <th className="w-11 px-5 py-3">
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={toggleSelectAll}
                      className="h-4 w-4 accent-accent"
                    />
                  </th>
                  <SortableHeader label="Product" sortKey="name" activeKey={sortKey} dir={sortDir} onClick={toggleSort} className="px-2" />
                  <SortableHeader label="Category" sortKey="cat" activeKey={sortKey} dir={sortDir} onClick={toggleSort} />
                  <SortableHeader label="Group" sortKey="group" activeKey={sortKey} dir={sortDir} onClick={toggleSort} />
                  <SortableHeader label="Price" sortKey="price" activeKey={sortKey} dir={sortDir} onClick={toggleSort} />
                  <th className="px-5 py-3 font-semibold">Sizes</th>
                  <SortableHeader label="Status" sortKey="status" activeKey={sortKey} dir={sortDir} onClick={toggleSort} />
                  <th className="px-3 py-3 font-semibold" title="Free delivery / Countdown strip">Flags</th>
                  <th className="px-5 py-3 font-semibold"></th>
                </tr>
              </thead>
              <tbody>
                {groupedByCategory
                  ? groupedByCategory.map(([cat, rows]) => (
                      <Fragment key={`cat-${cat}`}>
                        <tr className="border-t border-[#e3e8ef] bg-[#f1f4f8]">
                          <td colSpan={9} className="px-5 py-2 text-[10.5px] font-bold uppercase tracking-[.14em] text-[#6b7689]">
                            {cat} <span className="font-normal text-[#9aa4b4]">({rows.length})</span>
                          </td>
                        </tr>
                        {rows.map((p) => (
                          <ProductRow
                            key={p.id}
                            p={p}
                            selected={selectedIds.has(p.id)}
                            onToggleSelect={toggleSelect}
                            onOpenEdit={(id) => router.push(`/management/products/${id}`)}
                            onToggleActive={toggleActiveOne}
                            onToggleFlag={toggleFlagOne}
                            onDelete={(id, label) => setConfirmDelete({ ids: [id], label })}
                            onCopyLink={handleCopyLink}
                            priceEditing={priceEditId === p.id}
                            priceEditValue={priceEditValue}
                            onStartPriceEdit={startPriceEdit}
                            onPriceChange={setPriceEditValue}
                            onSavePrice={savePriceEdit}
                            onCancelPriceEdit={() => setPriceEditId(null)}
                          />
                        ))}
                      </Fragment>
                    ))
                  : paged.map((p) => (
                      <ProductRow
                        key={p.id}
                        p={p}
                        selected={selectedIds.has(p.id)}
                        onToggleSelect={toggleSelect}
                        onOpenEdit={(id) => router.push(`/management/products/${id}`)}
                        onToggleActive={toggleActiveOne}
                        onToggleFlag={toggleFlagOne}
                        onDelete={(id, label) => setConfirmDelete({ ids: [id], label })}
                        onCopyLink={handleCopyLink}
                        priceEditing={priceEditId === p.id}
                        priceEditValue={priceEditValue}
                        onStartPriceEdit={startPriceEdit}
                        onPriceChange={setPriceEditValue}
                        onSavePrice={savePriceEdit}
                        onCancelPriceEdit={() => setPriceEditId(null)}
                      />
                    ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && sorted.length > PAGE_SIZE && (
          <div className="flex items-center justify-between border-t border-[#e3e8ef] px-5 py-3.5">
            <span className="text-xs text-[#6b7689]">
              Page {pageClamped} of {totalPages} · {sorted.length} products
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={pageClamped <= 1}
                className="rounded-md border border-[#D4D4D8] px-3 py-1.5 text-xs font-bold text-[#4e5768] hover:bg-[#f1f4f8] disabled:opacity-30"
              >
                Previous
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={pageClamped >= totalPages}
                className="rounded-md border border-[#D4D4D8] px-3 py-1.5 text-xs font-bold text-[#4e5768] hover:bg-[#f1f4f8] disabled:opacity-30"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!confirmDelete}
        title={`Delete ${confirmDelete?.label ?? ""}?`}
        description="This will permanently remove the product and its image. This can't be undone."
        confirmLabel="Delete"
        danger
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (confirmDelete) deleteMany(confirmDelete.ids);
          setConfirmDelete(null);
        }}
      />
    </div>
  );
}

/**
 * Small square pill for a per-product boolean flag in the products table.
 * Green + full opacity when on, muted grey when off. Click toggles.
 */
function FlagToggle({
  on,
  onClick,
  glyph,
  labelOn,
  labelOff,
}: {
  on: boolean;
  onClick: () => void;
  glyph: string;
  labelOn: string;
  labelOff: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      role="switch"
      aria-checked={on}
      aria-label={on ? labelOn : labelOff}
      title={on ? labelOn : labelOff}
      className={`flex h-7 w-7 items-center justify-center rounded-md border text-[13px] leading-none transition-colors ${
        on
          ? "border-emerald-300 bg-emerald-50"
          : "border-[#e3e8ef] bg-[#f1f4f8] opacity-45 hover:opacity-70"
      }`}
    >
      <span aria-hidden>{glyph}</span>
    </button>
  );
}

function SortableHeader({
  label,
  sortKey,
  activeKey,
  dir,
  onClick,
  className = "",
}: {
  label: string;
  sortKey: SortKey;
  activeKey: SortKey | null;
  dir: SortDir;
  onClick: (key: SortKey) => void;
  className?: string;
}) {
  const active = activeKey === sortKey;
  return (
    <th className={`px-5 py-3 font-semibold ${className}`}>
      <button
        onClick={() => onClick(sortKey)}
        className={`flex items-center gap-1 border-none bg-transparent p-0 font-semibold uppercase tracking-[.1em] ${
          active ? "text-accent" : "text-[#6b7689] hover:text-[#4e5768]"
        }`}
      >
        {label}
        {active && <span className="text-[9px]">{dir === "asc" ? "▲" : "▼"}</span>}
      </button>
    </th>
  );
}

function ProductRow({
  p,
  selected,
  onToggleSelect,
  onOpenEdit,
  onToggleActive,
  onToggleFlag,
  onDelete,
  onCopyLink,
  priceEditing,
  priceEditValue,
  onStartPriceEdit,
  onPriceChange,
  onSavePrice,
  onCancelPriceEdit,
}: {
  p: AdminProduct;
  selected: boolean;
  onToggleSelect: (id: string) => void;
  onOpenEdit: (id: string) => void;
  onToggleActive: (p: AdminProduct) => void;
  onToggleFlag: (p: AdminProduct, flag: "freeDelivery" | "countdownStrip") => void;
  onDelete: (id: string, label: string) => void;
  onCopyLink: (slot: string) => void;
  priceEditing: boolean;
  priceEditValue: string;
  onStartPriceEdit: (p: AdminProduct) => void;
  onPriceChange: (v: string) => void;
  onSavePrice: (id: string) => void;
  onCancelPriceEdit: () => void;
}) {
  return (
    <tr className="border-t border-[#e3e8ef] hover:bg-[#f1f4f8]">
      <td className="px-5 py-3" onClick={(e) => e.stopPropagation()}>
        <input type="checkbox" checked={selected} onChange={() => onToggleSelect(p.id)} className="h-4 w-4 accent-accent" />
      </td>
      <td className="cursor-pointer px-2 py-2.5" onClick={() => onOpenEdit(p.id)}>
        <div className="flex items-center gap-3">
          <div className="relative h-11 w-11 flex-none overflow-hidden rounded-md bg-[#f1f4f8]">
            {p.image ? (
              <Image src={p.image} alt={p.name} fill sizes="44px" className="object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-[8px] uppercase text-[#9aa4b4]">No img</div>
            )}
          </div>
          <div className="min-w-0">
            <div className="truncate font-medium text-[#0c2747]">{p.name}</div>
            <div className="truncate text-xs text-[#6b7689]">{p.slot}</div>
          </div>
        </div>
      </td>
      <td className="cursor-pointer px-5 py-2.5 text-[#4e5768]" onClick={() => onOpenEdit(p.id)}>{p.cat}</td>
      <td className="cursor-pointer px-5 py-2.5" onClick={() => onOpenEdit(p.id)}>
        {p.group ? (
          <span className="rounded-full bg-white/8 px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[.08em] text-[#4e5768]">
            {p.group}
          </span>
        ) : (
          <span className="text-xs text-[#9aa4b4]">-</span>
        )}
      </td>
      <td className="px-5 py-2.5" onClick={(e) => e.stopPropagation()}>
        {priceEditing ? (
          <div className="flex items-center gap-1.5">
            <input
              autoFocus
              value={priceEditValue}
              onChange={(e) => onPriceChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") onSavePrice(p.id);
                if (e.key === "Escape") onCancelPriceEdit();
              }}
              className="w-24 rounded-md border border-accent/60 bg-white px-2 py-1 text-xs text-[#0c2747] outline-none"
            />
            <button onClick={() => onSavePrice(p.id)} className="text-emerald-700" aria-label="Save price">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M20 6 9 17l-5-5" /></svg>
            </button>
            <button onClick={onCancelPriceEdit} className="text-[#6b7689]" aria-label="Cancel">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M18 6 6 18M6 6l12 12" /></svg>
            </button>
          </div>
        ) : (
          <button onClick={() => onStartPriceEdit(p)} className="text-left hover:opacity-80" title="Click to edit price">
            <span className="font-semibold text-[#0c2747]">{p.price}</span>
            <span className="ml-1.5 text-xs text-[#9aa4b4] line-through">{p.was}</span>
          </button>
        )}
      </td>
      <td className="cursor-pointer px-5 py-2.5 text-[#6b7689]" onClick={() => onOpenEdit(p.id)}>
        {p.sizes.length > 0 ? p.sizes.join(", ") : <span className="text-[#9aa4b4]">-</span>}
      </td>
      <td className="px-5 py-2.5" onClick={(e) => e.stopPropagation()}>
        <button
          onClick={() => onToggleActive(p)}
          className={`inline-flex items-center rounded-full px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[.08em] ${
            p.active ? "bg-emerald-50 text-emerald-700" : "bg-white/8 text-[#6b7689]"
          }`}
        >
          {p.active ? "Active" : "Hidden"}
        </button>
      </td>
      <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
        <div className="flex gap-1">
          <FlagToggle
            on={p.freeDelivery}
            onClick={() => onToggleFlag(p, "freeDelivery")}
            glyph="🚚"
            labelOn="Free delivery ON"
            labelOff="Free delivery off"
          />
          <FlagToggle
            on={p.countdownStrip}
            onClick={() => onToggleFlag(p, "countdownStrip")}
            glyph="⏱"
            labelOn="Countdown strip ON"
            labelOff="Countdown strip off"
          />
        </div>
      </td>
      <td className="px-5 py-2.5" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-end gap-1">
          <button
            onClick={() => onCopyLink(p.slot)}
            className="rounded-md border-none bg-transparent px-2 py-1 text-xs font-semibold text-[#6b7689] hover:bg-[#f1f4f8]"
            title="Copy product page link"
          >
            Copy link
          </button>
          <button
            onClick={() => onDelete(p.id, p.name)}
            className="rounded-md border-none bg-transparent px-2 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
          >
            Delete
          </button>
        </div>
      </td>
    </tr>
  );
}
