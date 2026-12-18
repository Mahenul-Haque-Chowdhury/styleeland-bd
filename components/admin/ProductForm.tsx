"use client";

import { shrinkUpload } from "@/lib/shrinkUpload";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { useToast } from "@/components/admin/Toast";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { sanitizeRichText, richTextToPlain } from "@/lib/richText";
import { apiPost, apiPatch, apiDelete } from "@/lib/adminApi";
import { slugify } from "@/lib/products";

export type AdminProduct = {
  id: string;
  slot: string;
  group: string | null;
  cat: string;
  name: string;
  price: string;
  was: string;
  off: string;
  description: string;
  sizes: string[];
  outOfStockSizes: string[];
  colors: string[];
  sizeChart: string;
  image: string | null;
  images: string[];
  active: boolean;
  sortOrder: number;
  freeDelivery: boolean;
  countdownStrip: boolean;
  lpHeadline: string;
  lpMeasurementImage: string;
  lpDetails: string;
};

type Draft = Omit<AdminProduct, "id">;

const BLANK: Draft = {
  slot: "",
  group: null,
  cat: "",
  name: "",
  price: "",
  was: "",
  off: "",
  description: "",
  sizes: [],
  outOfStockSizes: [],
  colors: [],
  sizeChart: "",
  image: null,
  images: [],
  active: true,
  sortOrder: 0,
  freeDelivery: false,
  countdownStrip: false,
  lpHeadline: "",
  lpMeasurementImage: "",
  lpDetails: "",
};

type FieldErrors = Partial<Record<keyof Draft, string>>;

function validate(d: Draft): FieldErrors {
  const errors: FieldErrors = {};
  if (!d.slot.trim()) errors.slot = "Required";
  else if (!/^[a-z0-9-]+$/i.test(d.slot.trim())) errors.slot = "Letters, numbers, and dashes only";
  if (!d.cat.trim()) errors.cat = "Required";
  if (!d.name.trim()) errors.name = "Required";
  if (!d.price.trim()) errors.price = "Required";
  if (!d.was.trim()) errors.was = "Required";
  if (!d.off.trim()) errors.off = "Required";
  return errors;
}

export function ProductForm({
  mode,
  product,
  categories,
  groups,
}: {
  mode: "create" | "edit";
  product?: AdminProduct;
  categories: string[];
  groups: string[];
}) {
  const toast = useToast();
  const router = useRouter();

  const [draft, setDraft] = useState<Draft>(
    product
      ? {
          ...product,
          description: product.description ?? "",
          lpHeadline: product.lpHeadline ?? "",
          lpMeasurementImage: product.lpMeasurementImage ?? "",
          lpDetails: product.lpDetails ?? "",
        }
      : BLANK
  );
  // Landing page text: null = not customised, so the box shows (and the page
  // uses) the product name / description, and keeps following them.
  const [lpHeadline, setLpHeadline] = useState<string | null>(product?.lpHeadline?.trim() ? product.lpHeadline : null);
  const [lpDetails, setLpDetails] = useState<string | null>(product?.lpDetails?.trim() ? product.lpDetails : null);
  const inheritedDetails = richTextToPlain(draft.description).trim();
  const [newSizeText, setNewSizeText] = useState("");
  const [autoOff, setAutoOff] = useState<string | null>(null);

  function addSize() {
    const value = newSizeText.trim();
    if (!value) return;
    setDraft((d) => (d.sizes.includes(value) ? d : { ...d, sizes: [...d.sizes, value] }));
    setNewSizeText("");
  }

  function removeSize(size: string) {
    setDraft((d) => ({
      ...d,
      sizes: d.sizes.filter((s) => s !== size),
      outOfStockSizes: d.outOfStockSizes.filter((s) => s !== size),
    }));
  }

  function toggleSizeStock(size: string) {
    setDraft((d) => ({
      ...d,
      outOfStockSizes: d.outOfStockSizes.includes(size)
        ? d.outOfStockSizes.filter((s) => s !== size)
        : [...d.outOfStockSizes, size],
    }));
  }

  function computeDiscountLabel(price: string, was: string): string | null {
    const p = parseInt(price.replace(/[^0-9]/g, ""), 10);
    const w = parseInt(was.replace(/[^0-9]/g, ""), 10);
    if (!p || !w || w <= p) return null;
    const pct = Math.round(((w - p) / w) * 100);
    return `-${pct}%`;
  }

  function handlePriceOrWasChange(next: Partial<Pick<Draft, "price" | "was">>) {
    setDraft((d) => {
      const price = next.price ?? d.price;
      const was = next.was ?? d.was;
      const computed = computeDiscountLabel(price, was);
      // Only overwrite the offer field if it's empty, or still exactly what we
      // last auto-filled -- once the admin edits it themselves, stop touching it.
      const off = computed && (d.off === "" || d.off === autoOff) ? computed : d.off;
      if (computed) setAutoOff(computed);
      return { ...d, price, was, off };
    });
  }
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [activeImageIndexRaw, setActiveImageIndex] = useState(0);
  const activeImageIndex = Math.min(activeImageIndexRaw, Math.max(0, draft.images.length - 1));
  const [categoryNames, setCategoryNames] = useState(categories);
  const [groupNames, setGroupNames] = useState(groups);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [noSizes, setNoSizes] = useState((product?.sizes.length ?? 0) === 0);
  // Raw text so typing a trailing comma isn't eaten; draft.colors is the parsed list.
  const [colorText, setColorText] = useState((product?.colors ?? []).join(", "));
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function ensureCategoryExists(name: string) {
    if (categoryNames.includes(name)) return;
    try {
      await apiPost("/api/admin/categories", { name });
      setCategoryNames((list) => [...list, name]);
    } catch {
      // best-effort; product save still proceeds even if this fails
    }
  }

  async function ensureGroupExists(name: string) {
    if (groupNames.includes(name)) return;
    try {
      await apiPost("/api/admin/groups", { name });
      setGroupNames((list) => [...list, name]);
    } catch {
      // best-effort; product save still proceeds even if this fails
    }
  }

  async function handleUpload(files: FileList | File[]) {
    const list = Array.from(files);
    for (const file of list) {
      if (!file.type.startsWith("image/")) {
        toast.push("error", `${file.name} isn't an image`);
        continue;
      }
      if (file.size > 8 * 1024 * 1024) {
        toast.push("error", `${file.name} is too large (max 8MB)`);
        continue;
      }
      setUploading(true);
      try {
        const formData = new FormData();
        formData.append("file", await shrinkUpload(file));
        formData.append("slot", draft.slot || "draft");
        const res = await fetch("/api/admin/upload", { method: "POST", body: formData });
        if (!res.headers.get("content-type")?.includes("application/json")) {
          throw new Error(
            res.status === 401 || res.status === 403 || res.redirected
              ? "Your admin session expired. Reload the page and sign in again."
              : `Upload failed (server error ${res.status}).`
          );
        }
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Upload failed");
        setDraft((d) => {
          const images = [...d.images, data.url];
          return { ...d, images, image: d.image ?? images[0] };
        });
      } catch (e) {
        toast.push("error", e instanceof Error ? e.message : "Upload failed");
      } finally {
        setUploading(false);
      }
    }
  }

  const [uploadingMeasure, setUploadingMeasure] = useState(false);
  const measureInputRef = useRef<HTMLInputElement>(null);
  async function handleMeasureUpload(file: File) {
    if (!file.type.startsWith("image/")) {
      toast.push("error", "Please choose an image file");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.push("error", "Image is too large (max 8MB)");
      return;
    }
    setUploadingMeasure(true);
    try {
      const formData = new FormData();
      formData.append("file", await shrinkUpload(file));
      formData.append("slot", `${draft.slot || "draft"}-measure`);
      const res = await fetch("/api/admin/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setDraft((d) => ({ ...d, lpMeasurementImage: data.url }));
      toast.push("success", "Measurement image uploaded");
    } catch (e) {
      toast.push("error", e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploadingMeasure(false);
    }
  }

  function removeImage(index: number) {
    setDraft((d) => {
      const images = d.images.filter((_, i) => i !== index);
      return { ...d, images, image: images[0] ?? null };
    });
  }

  function makeCover(index: number) {
    setDraft((d) => {
      const images = [...d.images];
      const [chosen] = images.splice(index, 1);
      images.unshift(chosen);
      return { ...d, images, image: chosen };
    });
    setActiveImageIndex(0);
  }

  async function handleSave() {
    // Stored empty when it matches the product, so it keeps following it.
    const ownText = (value: string | null, inherited: string) =>
      value !== null && value.trim() !== inherited.trim() ? value.trim() : "";
    const finalDraft: Draft = {
      ...draft,
      ...(noSizes ? { sizes: [], outOfStockSizes: [] } : {}),
      lpHeadline: ownText(lpHeadline, draft.name),
      lpDetails: ownText(lpDetails, inheritedDetails),
    };
    const errors = validate(finalDraft);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      toast.push("error", "Please fix the highlighted fields");
      return;
    }

    if (finalDraft.cat) await ensureCategoryExists(finalDraft.cat);
    if (finalDraft.group) await ensureGroupExists(finalDraft.group);

    setSaving(true);
    try {
      if (mode === "create") {
        const data = await apiPost<{ product: { id: string } }>("/api/admin/products", finalDraft);
        if (finalDraft.image || finalDraft.images.length > 0) {
          await apiPatch(`/api/admin/products/${data.product.id}`, {
            image: finalDraft.image,
            images: finalDraft.images,
          });
        }
        toast.push("success", "Product created");
        router.push("/management/products");
        router.refresh();
      } else if (product) {
        await apiPatch(`/api/admin/products/${product.id}`, finalDraft);
        toast.push("success", "Product updated");
        router.push("/management/products");
        router.refresh();
      }
    } catch (err) {
      toast.push("error", err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!product) return;
    try {
      await apiDelete(`/api/admin/products/${product.id}`);
      toast.push("success", "Product deleted");
      router.push("/management/products");
      router.refresh();
    } catch (err) {
      toast.push("error", err instanceof Error ? err.message : "Could not delete product");
    }
  }

  async function handleCopyLink() {
    if (!product) return;
    const url = `${window.location.origin}/product/${product.slot}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.push("success", "Product link copied");
    } catch {
      toast.push("error", "Could not copy link");
    }
  }

  return (
    <div className="p-4 sm:p-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link href="/management/products" className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#6b7689] hover:text-[#4e5768]">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M15 6 9 12l6 6" /></svg>
            Back to products
          </Link>
          <h1 className="m-0 font-display text-3xl font-extrabold uppercase tracking-[.01em] text-[#0c2747]">
            {mode === "create" ? "New product" : product?.name}
          </h1>
        </div>
        {mode === "edit" && (
          <button
            onClick={handleCopyLink}
            className="flex items-center gap-2 rounded-lg border border-[#D4D4D8] px-4 py-2.5 text-sm font-bold uppercase tracking-[.1em] text-[#33405a] hover:bg-[#f1f4f8]"
          >
            Copy product link
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[380px_1fr]">
        <div className="flex flex-col gap-4">
          <div className="rounded-2xl border border-[#e3e8ef] bg-white p-5">
            <label className="mb-3 block text-[10.5px] font-bold uppercase tracking-[.14em] text-[#6b7689]">Images</label>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                if (e.dataTransfer.files.length) handleUpload(e.dataTransfer.files);
              }}
              className={`relative mb-3 aspect-square overflow-hidden rounded-lg border-2 border-dashed bg-[#f1f4f8] transition-colors ${
                dragActive ? "border-accent" : "border-[#e3e8ef]"
              }`}
            >
              {draft.images.length > 0 ? (
                <Image src={draft.images[activeImageIndex]} alt="" fill className="object-cover" />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center text-xs uppercase tracking-[.1em] text-[#9aa4b4]">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M4 16l4.5-4.5a2 2 0 0 1 2.8 0L16 16M14 14l1.5-1.5a2 2 0 0 1 2.8 0L20 14M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6Z" />
                  </svg>
                  Drag images here
                </div>
              )}
              {uploading && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-xs font-bold uppercase tracking-[.1em] text-[#0c2747]">
                  Uploading…
                </div>
              )}
            </div>

            {draft.images.length > 0 && (
              <div className="mb-3 flex flex-wrap gap-2">
                {draft.images.map((url, i) => (
                  <div key={url} className="group relative">
                    <button
                      onClick={() => setActiveImageIndex(i)}
                      className={`relative h-14 w-14 overflow-hidden rounded-md border-2 ${
                        i === activeImageIndex ? "border-accent" : "border-[#e3e8ef]"
                      }`}
                    >
                      <Image src={url} alt="" fill className="object-cover" />
                      {i === 0 && (
                        <span className="absolute bottom-0 left-0 right-0 bg-black/70 text-center text-[7px] font-bold uppercase text-[#0c2747]">
                          Cover
                        </span>
                      )}
                    </button>
                    <div className="absolute -right-1 -top-1 hidden gap-0.5 group-hover:flex">
                      {i !== 0 && (
                        <button
                          onClick={() => makeCover(i)}
                          title="Make cover image"
                          className="flex h-4.5 w-4.5 items-center justify-center rounded-full bg-accent text-[9px] text-[#0c2747]"
                        >
                          ★
                        </button>
                      )}
                      <button
                        onClick={() => removeImage(i)}
                        title="Remove image"
                        className="flex h-4.5 w-4.5 items-center justify-center rounded-full bg-rose-600 text-[9px] text-[#0c2747]"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.length) handleUpload(e.target.files);
                e.target.value = "";
              }}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="w-full rounded-lg border border-[#D4D4D8] bg-[#f1f4f8] px-3.5 py-2.5 text-xs font-bold uppercase tracking-[.1em] text-[#33405a] hover:border-accent disabled:opacity-50"
            >
              {uploading ? "Uploading…" : "Add image(s)"}
            </button>
            <p className="mt-2 text-[11px] text-[#9aa4b4]">
              First image is the cover shown in listings. Drag &amp; drop or select multiple files at once.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <div className="rounded-2xl border border-[#e3e8ef] bg-white p-6">
            <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="URL name (e.g. check-lungi)" error={fieldErrors.slot}>
                <input
                  value={draft.slot}
                  onChange={(e) => setDraft((d) => ({ ...d, slot: e.target.value }))}
                  className={inputClass(!!fieldErrors.slot)}
                />
              </Field>
              <Field label="Group">
                <ComboBox
                  value={draft.group}
                  options={groupNames}
                  allowNone
                  placeholder="No group"
                  onChange={(v) => setDraft((d) => ({ ...d, group: v }))}
                />
              </Field>
            </div>
            <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Category" error={fieldErrors.cat}>
                <ComboBox
                  value={draft.cat || null}
                  options={categoryNames}
                  placeholder="Select category"
                  onChange={(v) => setDraft((d) => ({ ...d, cat: v ?? "" }))}
                  hasError={!!fieldErrors.cat}
                />
              </Field>
              <Field label="Name" error={fieldErrors.name}>
                <input
                  value={draft.name}
                  onChange={(e) => setDraft((d) => ({
                      ...d,
                      name: e.target.value,
                      // New products: keep the URL name in step with the name until edited by hand.
                      slot: !product && (d.slot === "" || d.slot === slugify(d.name)) ? slugify(e.target.value) : d.slot,
                    }))}
                  className={inputClass(!!fieldErrors.name)}
                />
              </Field>
            </div>
            <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field label="Price" error={fieldErrors.price}>
                <input
                  value={draft.price}
                  onChange={(e) => handlePriceOrWasChange({ price: e.target.value })}
                  className={inputClass(!!fieldErrors.price)}
                />
              </Field>
              <Field label="Was" error={fieldErrors.was}>
                <input
                  value={draft.was}
                  onChange={(e) => handlePriceOrWasChange({ was: e.target.value })}
                  className={inputClass(!!fieldErrors.was)}
                />
              </Field>
              <Field label="Offer badge" error={fieldErrors.off}>
                <input
                  value={draft.off}
                  onChange={(e) => setDraft((d) => ({ ...d, off: e.target.value }))}
                  placeholder="e.g. -33% or -33% OFF!!"
                  className={inputClass(!!fieldErrors.off)}
                />
              </Field>
            </div>

            <div className="mb-5">
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-[10.5px] font-bold uppercase tracking-[.14em] text-[#6b7689]">Sizes</label>
                <label className="flex items-center gap-2 text-xs text-[#6b7689]">
                  <input
                    type="checkbox"
                    checked={noSizes}
                    onChange={(e) => setNoSizes(e.target.checked)}
                    className="h-3.5 w-3.5 accent-accent"
                  />
                  This product has no sizes
                </label>
              </div>
              {!noSizes && (
                <div className="flex flex-col gap-2.5">
                  {draft.sizes.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {draft.sizes.map((s) => {
                        const outOfStock = draft.outOfStockSizes.includes(s);
                        return (
                          <div
                            key={s}
                            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-sm font-bold ${
                              outOfStock ? "border-[#e3e8ef] bg-[#f1f4f8] text-[#9aa4b4]" : "border-[#D4D4D8] bg-[#f1f4f8] text-[#0c2747]"
                            }`}
                          >
                            <span>{s}</span>
                            <button
                              type="button"
                              onClick={() => toggleSizeStock(s)}
                              title={outOfStock ? "Mark back in stock" : "Mark out of stock"}
                              className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[.06em] ${
                                outOfStock ? "bg-[#e3e8ef] text-[#6b7689]" : "bg-emerald-50 text-emerald-700"
                              }`}
                            >
                              {outOfStock ? "Out of stock" : "In stock"}
                            </button>
                            <button
                              type="button"
                              onClick={() => removeSize(s)}
                              aria-label={`Remove size ${s}`}
                              className="ml-0.5 text-[#6b7689] hover:text-rose-600"
                            >
                              ×
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  <div className="flex gap-2">
                    <input
                      value={newSizeText}
                      onChange={(e) => setNewSizeText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addSize();
                        }
                      }}
                      placeholder="e.g. XL or 38"
                      className={inputClass(!!fieldErrors.sizes)}
                    />
                    <button
                      type="button"
                      onClick={addSize}
                      className="flex-none rounded-lg border border-[#D4D4D8] px-4 text-xs font-bold uppercase tracking-[.1em] text-[#33405a] hover:bg-[#f1f4f8]"
                    >
                      Add
                    </button>
                  </div>
                  {fieldErrors.sizes && <span className="text-xs text-rose-600">{fieldErrors.sizes}</span>}
                  <p className="text-[11px] text-[#9aa4b4]">
                    Click a size&apos;s stock label to toggle it in/out of stock. Customers see out-of-stock sizes greyed
                    out and can&apos;t select them.
                  </p>
                </div>
              )}
            </div>

            <div className="mb-5 grid gap-5 md:grid-cols-2">
              <div>
                <label htmlFor="pf-colors" className="mb-1.5 block text-[10.5px] font-bold uppercase tracking-[.14em] text-[#6b7689]">
                  Colours · <span className="bn normal-case tracking-normal">কালার</span>
                </label>
                <input
                  id="pf-colors"
                  value={colorText}
                  onChange={(e) => {
                    setColorText(e.target.value);
                    setDraft((d) => ({ ...d, colors: e.target.value.split(",").map((c) => c.trim()).filter(Boolean) }));
                  }}
                  placeholder="Black, White, Navy"
                  className={inputClass(false)}
                />
                <p className="mt-1.5 text-[11px] text-[#9aa4b4]">
                  Separate with commas. 2+ colours: the customer must pick one. 1 colour: shown, no choice. Empty: no colour.
                </p>
              </div>
              <div>
                <label htmlFor="pf-chart" className="mb-1.5 block text-[10.5px] font-bold uppercase tracking-[.14em] text-[#6b7689]">
                  Size chart · <span className="bn normal-case tracking-normal">সাইজ চার্ট</span>
                </label>
                <textarea
                  id="pf-chart"
                  value={draft.sizeChart}
                  onChange={(e) => setDraft((d) => ({ ...d, sizeChart: e.target.value }))}
                  rows={5}
                  placeholder={"Size, Chest, Length\n38, 40, 27\n40, 42, 28"}
                  className={`${inputClass(false)} font-mono text-[12.5px]`}
                />
                <p className="mt-1.5 text-[11px] text-[#9aa4b4]">
                  First line is the header. One row per size, values separated by commas, in inches. Empty: no size chart.
                </p>
              </div>
            </div>

            <div className="mb-5">
              <label className="mb-1.5 block text-[10.5px] font-bold uppercase tracking-[.14em] text-[#6b7689]">
                Product Description
              </label>
              <RichTextEditor
                value={draft.description}
                onChange={(html) => setDraft((d) => ({ ...d, description: html }))}
              />
              <p className="mt-1.5 text-[11px] text-[#9aa4b4]">
                Shown on the product page under &ldquo;Product Description&rdquo;. Only bold and italic are supported.
              </p>
            </div>

            <label className="flex items-center gap-2.5 text-sm text-[#4e5768]">
              <input
                type="checkbox"
                checked={draft.active}
                onChange={(e) => setDraft((d) => ({ ...d, active: e.target.checked }))}
                className="h-4 w-4 accent-accent"
              />
              Active (visible on storefront)
            </label>

            <div className="mt-5 flex flex-col gap-3 border-t border-[#e3e8ef] pt-5">
              <ToggleRow
                label="Free delivery"
                hint="Waives the delivery fee when a cart holds only free-delivery products."
                checked={draft.freeDelivery}
                onChange={(v) => setDraft((d) => ({ ...d, freeDelivery: v }))}
              />
              <ToggleRow
                label="Countdown strip"
                hint="Shows the urgency countdown strip on this product's page and its landing page."
                checked={draft.countdownStrip}
                onChange={(v) => setDraft((d) => ({ ...d, countdownStrip: v }))}
              />
            </div>
          </div>

          {/* Landing page (/lp/[slot]) content */}
          <section aria-labelledby="lp-heading" className="overflow-hidden rounded-2xl border-2 border-[#1d63c9] bg-[#f3f7fd]">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0c2747] px-6 py-4">
              <div className="min-w-0">
                <h2 id="lp-heading" className="m-0 text-lg font-bold text-white">Landing page (বাংলা)</h2>
                <p className="m-0 mt-0.5 break-all text-xs text-[#b8cdee]">/lp/{draft.slot || "[slot]"}</p>
              </div>
              {mode === "edit" && product?.slot && (
                <a
                  href={`/lp/${product.slot}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-none rounded-lg bg-white px-4 py-2 text-xs font-bold text-[#0c2747] hover:bg-[#b8cdee]"
                >
                  View page ↗
                </a>
              )}
            </div>
            <div className="p-6">
            <p className="mb-5 mt-0 text-[13px] text-[#4e5768]">
              The page your ads link to. Everything here is optional; empty sections are hidden.
            </p>

            <div className="mb-5">
              <label htmlFor="lp-headline" className="mb-1.5 block text-[13px] font-bold text-[#0c2747]">
                Headline
              </label>
              <textarea
                id="lp-headline"
                value={lpHeadline ?? draft.name}
                onChange={(e) => setLpHeadline(e.target.value)}
                onBlur={() => !lpHeadline?.trim() && setLpHeadline(null)}
                rows={2}
                placeholder="মাত্র ১৩৯৯ টাকায় ২পিস এক্সপোর্ট কোয়ালিটির কার্গো প্যান্ট কম্বো অফারে!"
                className={inputClass(false)}
              />
              <LandingTextHint custom={lpHeadline !== null} source="product name" onReset={() => setLpHeadline(null)} />
            </div>

            <div className="mb-5">
              <label className="mb-1.5 block text-[13px] font-bold text-[#0c2747]">
                Measurements image
              </label>
              {draft.lpMeasurementImage ? (
                <div className="mb-2 flex items-start gap-3">
                  <div className="relative h-24 w-32 flex-none overflow-hidden rounded-md border border-[#e3e8ef] bg-[#f1f4f8]">
                    <Image src={draft.lpMeasurementImage} alt="" fill className="object-contain" />
                  </div>
                  <button
                    type="button"
                    onClick={() => setDraft((d) => ({ ...d, lpMeasurementImage: "" }))}
                    className="rounded-md border border-rose-300 px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50"
                  >
                    Remove
                  </button>
                </div>
              ) : null}
              <input
                ref={measureInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleMeasureUpload(f);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => measureInputRef.current?.click()}
                disabled={uploadingMeasure}
                className="rounded-lg border border-[#D4D4D8] bg-[#f1f4f8] px-3.5 py-2.5 text-xs font-bold uppercase tracking-[.1em] text-[#33405a] hover:border-accent disabled:opacity-50"
              >
                {uploadingMeasure ? "Uploading…" : draft.lpMeasurementImage ? "Replace image" : "Upload image"}
              </button>
              <p className="mt-1.5 text-xs text-[#4e5768]">The size chart photo shown under &ldquo;Measurements&rdquo;.</p>
            </div>

            <div>
              <label htmlFor="lp-details" className="mb-1.5 block text-[13px] font-bold text-[#0c2747]">
                Product details
              </label>
              <textarea
                id="lp-details"
                value={lpDetails ?? inheritedDetails}
                onChange={(e) => setLpDetails(e.target.value)}
                onBlur={() => !lpDetails?.trim() && setLpDetails(null)}
                rows={12}
                placeholder={"কেন এটি বেছে নেবেন?\n✅ ৯৮% কটন: প্রিমিয়াম আরাম\n✅ ৬ পকেট ডিজাইন: প্রয়োজনীয় সব রাখার জায়গা"}
                className={inputClass(false)}
              />
              <LandingTextHint custom={lpDetails !== null} source="product description" onReset={() => setLpDetails(null)} />
              <p className="mt-1 text-xs text-[#4e5768]">
                Start a line with ✅ or * for a tick. <span className="font-bold text-[#0c2747]">Title: text</span> makes the title bold.
              </p>
            </div>
            </div>
          </section>

          <div className="flex gap-3">
            <button
              onClick={handleSave}
              disabled={saving}
              className="rounded-lg bg-accent px-6 py-3 text-xs font-bold uppercase tracking-[.14em] text-[#0c2747] hover:bg-accent/85 disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save product"}
            </button>
            <Link
              href="/management/products"
              className="flex items-center rounded-lg border border-[#D4D4D8] px-6 py-3 text-xs font-bold uppercase tracking-[.14em] text-[#4e5768] hover:bg-[#f1f4f8]"
            >
              Cancel
            </Link>
            {mode === "edit" && (
              <button
                onClick={() => setConfirmDelete(true)}
                className="ml-auto rounded-lg border border-rose-300 px-6 py-3 text-xs font-bold uppercase tracking-[.14em] text-rose-600 hover:bg-rose-50"
              >
                Delete
              </button>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title={`Delete ${product?.name ?? ""}?`}
        description="This will permanently remove the product and its images. This can't be undone."
        confirmLabel="Delete"
        danger
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          handleDelete();
        }}
      />
    </div>
  );
}

function ComboBox({
  value,
  options,
  onChange,
  placeholder = "Select…",
  allowNone = false,
  hasError = false,
}: {
  value: string | null;
  options: string[];
  onChange: (v: string | null) => void;
  placeholder?: string;
  allowNone?: boolean;
  hasError?: boolean;
}) {
  const [adding, setAdding] = useState(false);
  const [newValue, setNewValue] = useState("");

  if (adding) {
    return (
      <div className="flex gap-2">
        <input
          autoFocus
          value={newValue}
          onChange={(e) => setNewValue(e.target.value)}
          placeholder="New value…"
          className={inputClass(false)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              const v = newValue.trim();
              if (v) onChange(v);
              setAdding(false);
              setNewValue("");
            }
            if (e.key === "Escape") {
              setAdding(false);
              setNewValue("");
            }
          }}
        />
        <button
          type="button"
          onClick={() => {
            const v = newValue.trim();
            if (v) onChange(v);
            setAdding(false);
            setNewValue("");
          }}
          className="rounded-lg border border-[#D4D4D8] px-3 text-xs font-bold text-[#4e5768] hover:bg-[#f1f4f8]"
        >
          Add
        </button>
        <button
          type="button"
          onClick={() => {
            setAdding(false);
            setNewValue("");
          }}
          className="rounded-lg border border-[#D4D4D8] px-3 text-xs font-bold text-[#6b7689] hover:bg-[#f1f4f8]"
        >
          ×
        </button>
      </div>
    );
  }

  return (
    <select
      value={value ?? "__none__"}
      onChange={(e) => {
        if (e.target.value === "__add__") {
          setAdding(true);
          return;
        }
        onChange(e.target.value === "__none__" ? null : e.target.value);
      }}
      className={inputClass(hasError)}
    >
      {allowNone && <option value="__none__">{placeholder}</option>}
      {!allowNone && !value && <option value="__none__" disabled>{placeholder}</option>}
      {options.map((o) => (
        <option key={o} value={o}>{o}</option>
      ))}
      <option value="__add__">+ Add new…</option>
    </select>
  );
}

function ToggleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <div className="text-sm font-semibold text-[#0c2747]">{label}</div>
        <p className="mt-0.5 text-[11px] text-[#9aa4b4]">{hint}</p>
      </div>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        role="switch"
        aria-checked={checked}
        aria-label={label}
        className={`relative mt-1 h-5 w-9 flex-none rounded-full transition-colors ${
          checked ? "bg-emerald-500" : "bg-[#D4D4D8]"
        }`}
      >
        <span
          className={`absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-4" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
}

/** Says where a landing page text comes from, with a way back to the product's own. */
function LandingTextHint({ custom, source, onReset }: { custom: boolean; source: string; onReset: () => void }) {
  return (
    <p className="mt-1.5 text-xs text-[#4e5768]">
      {custom ? (
        <>
          Changed for the landing page only.{" "}
          <button type="button" onClick={onReset} className="border-none bg-transparent p-0 text-xs font-bold text-[#1d63c9] underline">
            Reset to {source}
          </button>
        </>
      ) : (
        <>Same as the {source}. Edit to change it on the landing page only.</>
      )}
    </p>
  );
}

function inputClass(hasError: boolean) {
  return `w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#0c2747] outline-none ${
    hasError ? "border-rose-400/60 focus:border-rose-400" : "border-[#e3e8ef] focus:border-accent"
  }`;
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[10.5px] font-bold uppercase tracking-[.14em] text-[#6b7689]">{label}</label>
      {children}
      {error && <span className="text-xs text-rose-600">{error}</span>}
    </div>
  );
}

/**
 * Bold/italic-only rich text editor. Emits sanitized HTML (only <b>/<i>).
 * The contentEditable div is only seeded from `value` on mount and when the
 * incoming value differs from what the user is typing, to avoid caret jumps.
 */
function RichTextEditor({ value, onChange }: { value: string; onChange: (html: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (el && el.innerHTML !== value) el.innerHTML = value;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function exec(cmd: "bold" | "italic") {
    ref.current?.focus();
    document.execCommand(cmd, false);
    if (ref.current) onChange(sanitizeRichText(ref.current.innerHTML));
  }

  const btn =
    "flex h-8 w-8 items-center justify-center rounded border border-[#D4D4D8] text-sm text-[#33405a] hover:bg-[#e3e8ef]";

  return (
    <div className="rounded-lg border border-[#e3e8ef] bg-white">
      <div className="flex gap-1.5 border-b border-[#e3e8ef] bg-[#f1f4f8] p-1.5">
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec("bold")} className={btn} title="Bold" aria-label="Bold">
          <span className="font-bold">B</span>
        </button>
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec("italic")} className={btn} title="Italic" aria-label="Italic">
          <span className="italic font-serif">I</span>
        </button>
      </div>
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        onInput={(e) => onChange(sanitizeRichText((e.target as HTMLDivElement).innerHTML))}
        onBlur={(e) => {
          const clean = sanitizeRichText((e.target as HTMLDivElement).innerHTML);
          (e.target as HTMLDivElement).innerHTML = clean;
          onChange(clean);
        }}
        onPaste={(e) => {
          e.preventDefault();
          const text = e.clipboardData.getData("text/plain");
          document.execCommand("insertText", false, text);
        }}
        className="min-h-35 max-h-90 overflow-y-auto px-3.5 py-2.5 text-sm leading-relaxed text-[#0c2747] outline-none [&_b]:font-bold [&_strong]:font-bold [&_i]:italic [&_em]:italic"
      />
    </div>
  );
}
