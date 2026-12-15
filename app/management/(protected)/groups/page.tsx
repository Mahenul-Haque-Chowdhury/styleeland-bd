"use client";

import { useCallback, useEffect, useState } from "react";
import { useToast } from "@/components/admin/Toast";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { TableSkeleton, EmptyState, ErrorBanner } from "@/components/admin/TableChrome";

type AdminGroup = {
  id: string;
  name: string;
  sortOrder: number;
};

type ProductCount = Record<string, number>;

export default function GroupsPage() {
  const toast = useToast();
  const [groups, setGroups] = useState<AdminGroup[]>([]);
  const [counts, setCounts] = useState<ProductCount>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState<AdminGroup | null>(null);
  const [deleteBlocked, setDeleteBlocked] = useState<{ group: AdminGroup; productCount: number } | null>(null);

  // Fetches groups + per-group product counts. Never flips the page spinner --
  // first paint is covered by the initial `loading` state, and post-mutation
  // refetches should update the list silently.
  const load = useCallback(async () => {
    try {
      const [groupRes, prodRes] = await Promise.all([fetch("/api/admin/groups"), fetch("/api/admin/products")]);
      const groupData = await groupRes.json();
      if (!groupRes.ok) throw new Error(groupData?.error || "Could not load groups");
      setGroups(groupData.groups);

      const prodData = await prodRes.json();
      if (prodRes.ok) {
        const c: ProductCount = {};
        for (const p of prodData.products as { group: string | null }[]) {
          if (!p.group) continue;
          c[p.group] = (c[p.group] ?? 0) + 1;
        }
        setCounts(c);
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load groups");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    async function run() {
      await load();
    }
    run();
  }, [load]);

  async function handleCreate() {
    const name = newName.trim();
    if (!name) return;
    setCreating(true);
    try {
      const res = await fetch("/api/admin/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Could not create group");
      setGroups((list) => [...list, data.group].sort((a, b) => a.name.localeCompare(b.name)));
      setNewName("");
      toast.push("success", "Group created");
    } catch (err) {
      toast.push("error", err instanceof Error ? err.message : "Could not create group");
    } finally {
      setCreating(false);
    }
  }

  function startEdit(g: AdminGroup) {
    setEditingId(g.id);
    setEditValue(g.name);
  }

  async function saveEdit(id: string) {
    const name = editValue.trim();
    if (!name) {
      setEditingId(null);
      return;
    }
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/admin/groups/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Could not update group");
      setGroups((list) => list.map((g) => (g.id === id ? data.group : g)));
      toast.push("success", "Group renamed");
      setEditingId(null);
      load();
    } catch (err) {
      toast.push("error", err instanceof Error ? err.message : "Could not update group");
    } finally {
      setSavingEdit(false);
    }
  }

  async function requestDelete(g: AdminGroup) {
    const count = counts[g.name] ?? 0;
    if (count > 0) {
      setDeleteBlocked({ group: g, productCount: count });
    } else {
      setConfirmDelete(g);
    }
  }

  async function performDelete(g: AdminGroup, force: boolean) {
    const prev = groups;
    setGroups((list) => list.filter((x) => x.id !== g.id));
    try {
      const res = await fetch(`/api/admin/groups/${g.id}${force ? "?force=true" : ""}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || "Could not delete group");
      }
      toast.push("success", "Group deleted");
    } catch (err) {
      setGroups(prev);
      toast.push("error", err instanceof Error ? err.message : "Could not delete group");
    }
  }

  return (
    <div className="p-4 sm:p-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="m-0 font-display text-3xl font-extrabold uppercase tracking-[.01em] text-[#0c2747]">Groups<span className="bn-title">গ্রুপ</span></h1>
          <p className="mt-1 text-sm text-[#6b7689]">
            {groups.length} group{groups.length === 1 ? "" : "s"} - used to feature products (Best Seller, Combo Offers, etc.)
          </p>
        </div>
      </div>

      {error && <ErrorBanner message={error} />}

      <div className="mb-6 rounded-2xl border border-[#e3e8ef] bg-white p-5">
        <label className="mb-2 block text-[10.5px] font-bold uppercase tracking-[.14em] text-[#6b7689]">Add a new group</label>
        <div className="flex gap-3">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleCreate();
            }}
            placeholder="e.g. New Arrivals"
            className="flex-1 rounded-lg border border-[#e3e8ef] bg-white px-3.5 py-2.5 text-sm text-[#0c2747] outline-none focus:border-accent"
          />
          <button
            onClick={handleCreate}
            disabled={creating || !newName.trim()}
            className="rounded-lg bg-accent px-5 py-2.5 text-xs font-bold uppercase tracking-[.12em] text-[#0c2747] hover:bg-accent/85 disabled:opacity-50"
          >
            {creating ? "Adding…" : "Add group"}
          </button>
        </div>
        <p className="mt-2 text-xs text-[#9aa4b4]">
          Assign products to a group from the Products page. Renaming a group here (e.g. &quot;Winter Combo&quot; to &quot;Summer
          Sale&quot;) updates every product already using it.
        </p>
      </div>

      <div className="rounded-2xl border border-[#e3e8ef] bg-white">
        {loading ? (
          <TableSkeleton rows={4} cols={3} />
        ) : groups.length === 0 ? (
          <EmptyState
            title="No groups yet"
            description="Add your first group above, e.g. Best Seller or Combo Offers."
            icon={
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            }
          />
        ) : (
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-[.1em] text-[#6b7689]">
                <th className="px-5 py-3 font-semibold">Name</th>
                <th className="px-5 py-3 font-semibold">Products</th>
                <th className="px-5 py-3 font-semibold"></th>
              </tr>
            </thead>
            <tbody>
              {groups.map((g) => (
                <tr key={g.id} className="border-t border-[#e3e8ef] hover:bg-[#f1f4f8]">
                  <td className="px-5 py-3">
                    {editingId === g.id ? (
                      <input
                        autoFocus
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") saveEdit(g.id);
                          if (e.key === "Escape") setEditingId(null);
                        }}
                        className="w-full max-w-xs rounded-md border border-accent/60 bg-white px-2.5 py-1.5 text-sm text-[#0c2747] outline-none"
                      />
                    ) : (
                      <span className="font-medium text-[#0c2747]">{g.name}</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-[#4e5768]">{counts[g.name] ?? 0}</td>
                  <td className="px-5 py-3">
                    <div className="flex justify-end gap-2">
                      {editingId === g.id ? (
                        <>
                          <button
                            onClick={() => saveEdit(g.id)}
                            disabled={savingEdit}
                            className="rounded-md border border-[#D4D4D8] px-3 py-1.5 text-xs font-bold text-[#33405a] hover:bg-[#f1f4f8] disabled:opacity-50"
                          >
                            Save
                          </button>
                          <button
                            onClick={() => setEditingId(null)}
                            className="rounded-md border border-[#D4D4D8] px-3 py-1.5 text-xs font-bold text-[#6b7689] hover:bg-[#f1f4f8]"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() => startEdit(g)}
                            className="rounded-md border-none bg-transparent px-2 py-1 text-xs font-semibold text-[#4e5768] hover:bg-[#f1f4f8]"
                          >
                            Rename
                          </button>
                          <button
                            onClick={() => requestDelete(g)}
                            className="rounded-md border-none bg-transparent px-2 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                          >
                            Delete
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <ConfirmDialog
        open={!!confirmDelete}
        title={`Delete "${confirmDelete?.name ?? ""}"?`}
        description="This group has no products in it. This can't be undone."
        confirmLabel="Delete"
        danger
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (confirmDelete) performDelete(confirmDelete, false);
          setConfirmDelete(null);
        }}
      />

      <ConfirmDialog
        open={!!deleteBlocked}
        title={`Delete "${deleteBlocked?.group.name ?? ""}" anyway?`}
        description={`${deleteBlocked?.productCount} product${deleteBlocked?.productCount === 1 ? " is" : "s are"} still using this group. Deleting it will not remove those products, but they'll keep this group name even though it's gone from the list. Consider re-grouping them first.`}
        confirmLabel="Delete anyway"
        danger
        onCancel={() => setDeleteBlocked(null)}
        onConfirm={() => {
          if (deleteBlocked) performDelete(deleteBlocked.group, true);
          setDeleteBlocked(null);
        }}
      />
    </div>
  );
}
