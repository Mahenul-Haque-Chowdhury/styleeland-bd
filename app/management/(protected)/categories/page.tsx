"use client";

import { shrinkUpload } from "@/lib/shrinkUpload";
import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useToast } from "@/components/admin/Toast";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { TableSkeleton, EmptyState, ErrorBanner } from "@/components/admin/TableChrome";

type AdminCategory = {
  id: string;
  name: string;
  image: string | null;
  parent: string | null;
  sortOrder: number;
};

// Departments first, each followed by its categories (alphabetical within).
function ordered(list: AdminCategory[]): AdminCategory[] {
  const byName = (a: AdminCategory, b: AdminCategory) => a.name.localeCompare(b.name);
  const depts = list.filter((c) => !c.parent).sort((a, b) => a.sortOrder - b.sortOrder || byName(a, b));
  const out: AdminCategory[] = [];
  for (const d of depts) out.push(d, ...list.filter((c) => c.parent === d.name).sort(byName));
  // Orphans whose department was deleted still show, at the end.
  return out.concat(list.filter((c) => !out.includes(c)));
}

type ProductCount = Record<string, number>;

export default function CategoriesPage() {
  const toast = useToast();
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [counts, setCounts] = useState<ProductCount>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [newName, setNewName] = useState("");
  const [newParent, setNewParent] = useState("");
  const [movingId, setMovingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const [confirmDelete, setConfirmDelete] = useState<AdminCategory | null>(null);
  const [deleteBlocked, setDeleteBlocked] = useState<{ category: AdminCategory; productCount: number } | null>(null);

  // Fetches categories + per-category product counts. Never flips the page
  // spinner -- first paint is covered by the initial `loading` state, and
  // post-mutation refetches should update the list silently.
  const load = useCallback(async () => {
    try {
      const [catRes, prodRes] = await Promise.all([fetch("/api/admin/categories"), fetch("/api/admin/products")]);
      const catData = await catRes.json();
      if (!catRes.ok) throw new Error(catData?.error || "Could not load categories");
      setCategories(catData.categories);

      const prodData = await prodRes.json();
      if (prodRes.ok) {
        const c: ProductCount = {};
        for (const p of prodData.products as { cat: string }[]) {
          c[p.cat] = (c[p.cat] ?? 0) + 1;
        }
        setCounts(c);
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load categories");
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
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, parent: newParent || null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Could not create category");
      setCategories((list) => [...list, data.category]);
      setNewName("");
      toast.push("success", newParent ? `Category added under ${newParent}` : "Department created");
    } catch (err) {
      toast.push("error", err instanceof Error ? err.message : "Could not create category");
    } finally {
      setCreating(false);
    }
  }

  async function moveTo(c: AdminCategory, parent: string) {
    setMovingId(c.id);
    try {
      const res = await fetch(`/api/admin/categories/${c.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ parent: parent || null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Could not move category");
      setCategories((list) => list.map((x) => (x.id === c.id ? data.category : x)));
      toast.push("success", parent ? `Moved under ${parent}` : "Now a department");
    } catch (err) {
      toast.push("error", err instanceof Error ? err.message : "Could not move category");
    } finally {
      setMovingId(null);
    }
  }

  function startEdit(c: AdminCategory) {
    setEditingId(c.id);
    setEditValue(c.name);
  }

  async function saveEdit(id: string) {
    const name = editValue.trim();
    if (!name) {
      setEditingId(null);
      return;
    }
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/admin/categories/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Could not update category");
      setCategories((list) => list.map((c) => (c.id === id ? data.category : c)));
      toast.push("success", "Category renamed");
      setEditingId(null);
      load();
    } catch (err) {
      toast.push("error", err instanceof Error ? err.message : "Could not update category");
    } finally {
      setSavingEdit(false);
    }
  }

  async function uploadImage(c: AdminCategory, file: File) {
    if (!file.type.startsWith("image/")) {
      toast.push("error", "Please choose an image file");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.push("error", "Image is too large (max 8MB)");
      return;
    }
    setUploadingId(c.id);
    try {
      const formData = new FormData();
      formData.append("file", await shrinkUpload(file));
      formData.append("slot", `category-${c.id}`);
      const uploadRes = await fetch("/api/admin/upload", { method: "POST", body: formData });
      const uploadData = await uploadRes.json();
      if (!uploadRes.ok) throw new Error(uploadData.error || "Upload failed");

      const patchRes = await fetch(`/api/admin/categories/${c.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: uploadData.url }),
      });
      const patchData = await patchRes.json();
      if (!patchRes.ok) throw new Error(patchData?.error || "Could not save image");

      setCategories((list) => list.map((x) => (x.id === c.id ? patchData.category : x)));
      toast.push("success", "Category image updated");
    } catch (err) {
      toast.push("error", err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploadingId(null);
    }
  }

  async function requestDelete(c: AdminCategory) {
    const count = counts[c.name] ?? 0;
    if (count > 0) {
      setDeleteBlocked({ category: c, productCount: count });
    } else {
      setConfirmDelete(c);
    }
  }

  async function performDelete(c: AdminCategory, force: boolean) {
    const prev = categories;
    setCategories((list) => list.filter((x) => x.id !== c.id));
    try {
      const res = await fetch(`/api/admin/categories/${c.id}${force ? "?force=true" : ""}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || "Could not delete category");
      }
      toast.push("success", "Category deleted");
    } catch (err) {
      setCategories(prev);
      toast.push("error", err instanceof Error ? err.message : "Could not delete category");
    }
  }

  const departments = categories
    .filter((c) => !c.parent)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));

  return (
    <div className="p-4 sm:p-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="m-0 font-display text-3xl font-extrabold uppercase tracking-[.01em] text-[#0c2747]">Categories<span className="bn-title">ক্যাটাগরি</span></h1>
          <p className="mt-1 text-sm text-[#6b7689]">
            {categories.length} categor{categories.length === 1 ? "y" : "ies"} - shown in the storefront navbar
          </p>
        </div>
      </div>

      {error && <ErrorBanner message={error} />}

      <div className="mb-6 rounded-2xl border border-[#e3e8ef] bg-white p-5">
        <label className="mb-2 block text-[10.5px] font-bold uppercase tracking-[.14em] text-[#6b7689]">Add a new category</label>
        <div className="flex flex-wrap gap-3">
          <select
            value={newParent}
            onChange={(e) => setNewParent(e.target.value)}
            aria-label="Department"
            className="rounded-lg border border-[#e3e8ef] bg-white px-3 py-2.5 text-sm text-[#0c2747] outline-none focus:border-accent"
          >
            <option value="">New department (top level)</option>
            {departments.map((d) => (
              <option key={d.id} value={d.name}>
                Under {d.name}
              </option>
            ))}
          </select>
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleCreate();
            }}
            placeholder="e.g. Hoodies"
            className="min-w-[180px] flex-1 rounded-lg border border-[#e3e8ef] bg-white px-3.5 py-2.5 text-sm text-[#0c2747] outline-none focus:border-accent"
          />
          <button
            onClick={handleCreate}
            disabled={creating || !newName.trim()}
            className="rounded-lg bg-accent px-5 py-2.5 text-xs font-bold uppercase tracking-[.12em] text-[#0c2747] hover:bg-accent/85 disabled:opacity-50"
          >
            {creating ? "Adding…" : "Add category"}
          </button>
        </div>
        <p className="mt-2 text-xs text-[#9aa4b4]">
          Departments (Men, Women, Kids...) are the top-level tabs in the navbar; categories sit under one. A category shows
          on the storefront as soon as it&apos;s added, even before it has products.
        </p>
      </div>

      <div className="rounded-2xl border border-[#e3e8ef] bg-white">
        {loading ? (
          <TableSkeleton rows={5} cols={5} />
        ) : categories.length === 0 ? (
          <EmptyState
            title="No categories yet"
            description="Add your first category above to have it show on the storefront."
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
                <th className="w-16 px-5 py-3 font-semibold">Image</th>
                <th className="px-5 py-3 font-semibold">Name</th>
                <th className="px-5 py-3 font-semibold">Department</th>
                <th className="px-5 py-3 font-semibold">Products</th>
                <th className="px-5 py-3 font-semibold"></th>
              </tr>
            </thead>
            <tbody>
              {ordered(categories).map((c) => (
                <tr key={c.id} className={`border-t border-[#e3e8ef] hover:bg-[#f1f4f8] ${c.parent ? "" : "bg-[#f7f9fc]"}`}>
                  <td className="px-5 py-3">
                    <button
                      onClick={() => fileInputRefs.current[c.id]?.click()}
                      disabled={uploadingId === c.id}
                      className="relative h-11 w-11 flex-none overflow-hidden rounded-md border border-[#e3e8ef] bg-[#f1f4f8] disabled:opacity-50"
                      title="Click to upload image"
                    >
                      {c.image ? (
                        <Image src={c.image} alt={c.name} fill sizes="44px" className="object-cover" />
                      ) : (
                        <span className="flex h-full items-center justify-center text-[8px] uppercase text-[#9aa4b4]">
                          {uploadingId === c.id ? "…" : "+"}
                        </span>
                      )}
                    </button>
                    <input
                      ref={(el) => {
                        fileInputRefs.current[c.id] = el;
                      }}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) uploadImage(c, file);
                        e.target.value = "";
                      }}
                    />
                  </td>
                  <td className="px-5 py-3">
                    {editingId === c.id ? (
                      <input
                        autoFocus
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") saveEdit(c.id);
                          if (e.key === "Escape") setEditingId(null);
                        }}
                        className="w-full max-w-xs rounded-md border border-accent/60 bg-white px-2.5 py-1.5 text-sm text-[#0c2747] outline-none"
                      />
                    ) : (
                      <span className={c.parent ? "pl-4 font-medium text-[#0c2747]" : "font-bold text-[#0c2747]"}>
                        {c.parent && <span className="mr-1.5 text-[#9aa4b4]">└</span>}
                        {c.name}
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    <select
                      value={c.parent ?? ""}
                      disabled={movingId === c.id}
                      onChange={(e) => moveTo(c, e.target.value)}
                      aria-label={`Department for ${c.name}`}
                      className="rounded-md border border-[#e3e8ef] bg-white px-2 py-1.5 text-xs text-[#33405a] outline-none focus:border-accent disabled:opacity-50"
                    >
                      <option value="">Department (top level)</option>
                      {departments
                        .filter((d) => d.id !== c.id)
                        .map((d) => (
                          <option key={d.id} value={d.name}>
                            {d.name}
                          </option>
                        ))}
                    </select>
                  </td>
                  <td className="px-5 py-3 text-[#4e5768]">{counts[c.name] ?? 0}</td>
                  <td className="px-5 py-3">
                    <div className="flex justify-end gap-2">
                      {editingId === c.id ? (
                        <>
                          <button
                            onClick={() => saveEdit(c.id)}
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
                            onClick={() => startEdit(c)}
                            className="rounded-md border-none bg-transparent px-2 py-1 text-xs font-semibold text-[#4e5768] hover:bg-[#f1f4f8]"
                          >
                            Rename
                          </button>
                          <button
                            onClick={() => requestDelete(c)}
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
        description="This category has no products in it. This can't be undone."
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
        title={`Delete "${deleteBlocked?.category.name ?? ""}" anyway?`}
        description={`${deleteBlocked?.productCount} product${deleteBlocked?.productCount === 1 ? " is" : "s are"} still using this category. Deleting it will not remove those products, but they'll keep this category name even though it's gone from the list. Consider re-categorizing them first.`}
        confirmLabel="Delete anyway"
        danger
        onCancel={() => setDeleteBlocked(null)}
        onConfirm={() => {
          if (deleteBlocked) performDelete(deleteBlocked.category, true);
          setDeleteBlocked(null);
        }}
      />
    </div>
  );
}
