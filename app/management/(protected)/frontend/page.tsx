"use client";

import { shrinkUpload } from "@/lib/shrinkUpload";
import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useToast } from "@/components/admin/Toast";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { TableSkeleton, ErrorBanner } from "@/components/admin/TableChrome";

type HeroSlide = {
  id: string;
  sortOrder: number;
  image: string | null;
  eyebrow: string;
  title: string;
  copy: string;
  ctaLabel: string;
  ctaHref: string;
};

export default function FrontendPage() {
  const toast = useToast();
  const [slides, setSlides] = useState<HeroSlide[]>([]);
  const [menuFeatureImage, setMenuFeatureImage] = useState<string | null>(null);
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const menuFileRef = useRef<HTMLInputElement>(null);
  const [uploadingMenuImage, setUploadingMenuImage] = useState(false);

  // Fetches hero slides + settings. Never flips the page spinner -- first paint
  // is covered by the initial `loading` state, and post-mutation refetches
  // should update the content silently.
  const load = useCallback(async () => {
    try {
      const [heroRes, settingsRes] = await Promise.all([fetch("/api/admin/hero"), fetch("/api/admin/settings")]);
      const heroData = await heroRes.json();
      if (!heroRes.ok) throw new Error(heroData?.error || "Could not load hero slides");
      setSlides(heroData.slides);

      const settingsData = await settingsRes.json();
      if (settingsRes.ok) {
        setMenuFeatureImage(settingsData.settings?.menuFeatureImage ?? null);
        setWhatsappNumber(settingsData.settings?.whatsappNumber ?? "");
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load frontend content");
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

  async function addSlide() {
    try {
      const res = await fetch("/api/admin/hero", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Could not add slide");
      setSlides((list) => [...list, data.slide]);
      toast.push("success", "Slide added");
    } catch (err) {
      toast.push("error", err instanceof Error ? err.message : "Could not add slide");
    }
  }

  async function updateSlide(id: string, patch: Partial<HeroSlide>) {
    setSlides((list) => list.map((s) => (s.id === id ? { ...s, ...patch } : s)));
    try {
      const res = await fetch(`/api/admin/hero/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error();
    } catch {
      toast.push("error", "Could not save change");
      load();
    }
  }

  async function deleteSlide(id: string) {
    const prev = slides;
    setSlides((list) => list.filter((s) => s.id !== id));
    try {
      const res = await fetch(`/api/admin/hero/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      toast.push("success", "Slide deleted");
    } catch {
      setSlides(prev);
      toast.push("error", "Could not delete slide");
    }
  }

  async function uploadSlideImage(id: string, file: File) {
    if (!file.type.startsWith("image/")) {
      toast.push("error", "Please choose an image file");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.push("error", "Image is too large (max 8MB)");
      return;
    }
    try {
      const formData = new FormData();
      formData.append("file", await shrinkUpload(file));
      formData.append("slot", `hero-${id}`);
      const res = await fetch("/api/admin/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      await updateSlide(id, { image: data.url });
      toast.push("success", "Image uploaded");
    } catch (e) {
      toast.push("error", e instanceof Error ? e.message : "Upload failed");
    }
  }

  async function uploadMenuFeatureImage(file: File) {
    if (!file.type.startsWith("image/")) {
      toast.push("error", "Please choose an image file");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.push("error", "Image is too large (max 8MB)");
      return;
    }
    setUploadingMenuImage(true);
    try {
      const formData = new FormData();
      formData.append("file", await shrinkUpload(file));
      formData.append("slot", "menu-feature");
      const res = await fetch("/api/admin/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setMenuFeatureImage(data.url);
      await saveSettings({ menuFeatureImage: data.url });
      toast.push("success", "Menu feature image updated");
    } catch (e) {
      toast.push("error", e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploadingMenuImage(false);
    }
  }

  async function saveSettings(patch: Record<string, string>) {
    setSavingSettings(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error();
    } catch {
      toast.push("error", "Could not save setting");
    } finally {
      setSavingSettings(false);
    }
  }

  if (loading) {
    return (
      <div className="p-4 sm:p-8">
        <TableSkeleton rows={4} cols={1} />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-8">
      <div className="mb-6">
        <h1 className="m-0 font-display text-3xl font-extrabold uppercase tracking-[.01em] text-[#0c2747]">Frontend<span className="bn-title">ওয়েবসাইট সেটিং</span></h1>
        <p className="mt-1 text-sm text-[#6b7689]">Edit the home page hero banner, its text, and the shop menu feature image</p>
      </div>

      {error && <ErrorBanner message={error} />}

      <div className="mb-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="m-0 text-sm font-bold uppercase tracking-[.14em] text-[#0c2747]">
            Home hero banner ({slides.length}/3)
          </h2>
          <button
            onClick={addSlide}
            disabled={slides.length >= 3}
            className="rounded-lg border border-[#D4D4D8] px-3.5 py-2 text-xs font-bold uppercase tracking-[.1em] text-[#33405a] hover:bg-[#f1f4f8] disabled:opacity-40"
          >
            + Add slide
          </button>
        </div>

        <div className="flex flex-col gap-5">
          {slides.map((slide, i) => (
            <HeroSlideEditor
              key={slide.id}
              slide={slide}
              index={i}
              onChange={(patch) => updateSlide(slide.id, patch)}
              onUploadImage={(file) => uploadSlideImage(slide.id, file)}
              onDelete={() => setConfirmDeleteId(slide.id)}
            />
          ))}
          {slides.length === 0 && (
            <div className="rounded-2xl border border-[#e3e8ef] bg-white p-8 text-center text-sm text-[#6b7689]">
              No hero slides yet. Add up to 3 to show a rotating banner on the home page.
            </div>
          )}
        </div>
      </div>

      <div>
        <h2 className="mb-4 text-sm font-bold uppercase tracking-[.14em] text-[#0c2747]">Shop menu feature image</h2>
        <div className="max-w-xs rounded-2xl border border-[#e3e8ef] bg-white p-5">
          <div className="relative mb-3 aspect-[3/2] overflow-hidden rounded-lg bg-[#f1f4f8]">
            {menuFeatureImage ? (
              <Image src={menuFeatureImage} alt="" fill className="object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-xs uppercase tracking-[.1em] text-[#9aa4b4]">
                No image
              </div>
            )}
          </div>
          <input
            ref={menuFileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) uploadMenuFeatureImage(file);
              e.target.value = "";
            }}
          />
          <button
            onClick={() => menuFileRef.current?.click()}
            disabled={uploadingMenuImage || savingSettings}
            className="w-full rounded-lg border border-[#D4D4D8] bg-[#f1f4f8] px-3.5 py-2.5 text-xs font-bold uppercase tracking-[.1em] text-[#33405a] hover:border-accent disabled:opacity-50"
          >
            {uploadingMenuImage ? "Uploading…" : "Replace image"}
          </button>
          <p className="mt-2 text-[11px] text-[#9aa4b4]">
            Shown in the &quot;Shop&quot; dropdown menu in the site header, next to the category list.
          </p>
        </div>
      </div>

      <div className="mt-8">
        <h2 className="mb-4 text-sm font-bold uppercase tracking-[.14em] text-[#0c2747]">WhatsApp ordering</h2>
        <div className="max-w-md rounded-2xl border border-[#e3e8ef] bg-white p-5">
          <label className="text-[10.5px] font-bold uppercase tracking-[.14em] text-[#6b7689]">
            WhatsApp Business number
          </label>
          <input
            value={whatsappNumber}
            onChange={(e) => setWhatsappNumber(e.target.value)}
            onBlur={() => saveSettings({ whatsappNumber: whatsappNumber.trim() })}
            placeholder="01577184053"
            inputMode="numeric"
            className="mt-1.5 w-full rounded-lg border border-[#e3e8ef] bg-white px-3.5 py-2.5 text-sm text-[#0c2747] outline-none focus:border-accent"
          />
          <p className="mt-2 text-[11px] text-[#9aa4b4]">
            Used by the floating WhatsApp button and the &quot;WhatsApp-এ অর্ডার করুন&quot; button on every product
            page. Local format (01…) is fine, the country code is added automatically.
          </p>
        </div>
      </div>

      <ConfirmDialog
        open={!!confirmDeleteId}
        title="Delete this hero slide?"
        description="This can't be undone."
        confirmLabel="Delete"
        danger
        onCancel={() => setConfirmDeleteId(null)}
        onConfirm={() => {
          if (confirmDeleteId) deleteSlide(confirmDeleteId);
          setConfirmDeleteId(null);
        }}
      />
    </div>
  );
}

function HeroSlideEditor({
  slide,
  index,
  onChange,
  onUploadImage,
  onDelete,
}: {
  slide: HeroSlide;
  index: number;
  onChange: (patch: Partial<HeroSlide>) => void;
  onUploadImage: (file: File) => void;
  onDelete: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);

  return (
    <div className="rounded-2xl border border-[#e3e8ef] bg-white p-5">
      <div className="mb-4 flex items-center justify-between">
        <span className="text-sm font-bold text-[#0c2747]">Slide {index + 1}</span>
        <button
          onClick={onDelete}
          className="rounded-md border-none bg-transparent px-2 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
        >
          Delete slide
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[280px_1fr]">
        <div>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              const file = e.dataTransfer.files?.[0];
              if (file) onUploadImage(file);
            }}
            className={`relative mb-3 aspect-[16/7] overflow-hidden rounded-lg border-2 border-dashed bg-[#f1f4f8] transition-colors ${
              dragActive ? "border-accent" : "border-[#e3e8ef]"
            }`}
          >
            {slide.image ? (
              <Image src={slide.image} alt="" fill className="object-cover" />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center text-xs uppercase tracking-[.1em] text-[#9aa4b4]">
                Drag image here
              </div>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onUploadImage(file);
              e.target.value = "";
            }}
          />
          <button
            onClick={() => fileRef.current?.click()}
            className="w-full rounded-lg border border-[#D4D4D8] bg-[#f1f4f8] px-3.5 py-2.5 text-xs font-bold uppercase tracking-[.1em] text-[#33405a] hover:border-accent"
          >
            {slide.image ? "Replace image" : "Upload image"}
          </button>
          <p className="mt-2 text-[11px] text-[#9aa4b4]">Recommended 1920x840</p>
        </div>

        <div className="flex flex-col gap-3">
          <Field label="Eyebrow label">
            <DebouncedInput value={slide.eyebrow} onCommit={(v) => onChange({ eyebrow: v })} placeholder="e.g. Winter Drop 01" />
          </Field>
          <Field label="Title">
            <DebouncedTextarea
              value={slide.title}
              onCommit={(v) => onChange({ title: v })}
              placeholder="e.g. Heavyweight tees.&#10;Half the price."
              rows={2}
            />
          </Field>
          <Field label="Description">
            <DebouncedTextarea
              value={slide.copy}
              onCommit={(v) => onChange({ copy: v })}
              placeholder="e.g. Two-piece combed cotton tee combo at Tk 990."
              rows={2}
            />
          </Field>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Button text">
              <DebouncedInput value={slide.ctaLabel} onCommit={(v) => onChange({ ctaLabel: v })} placeholder="e.g. Shop the combo" />
            </Field>
            <Field label="Button link">
              <DebouncedInput value={slide.ctaHref} onCommit={(v) => onChange({ ctaHref: v })} placeholder="e.g. /combo" />
            </Field>
          </div>
        </div>
      </div>
    </div>
  );
}

function DebouncedInput({
  value,
  onCommit,
  placeholder,
}: {
  value: string;
  onCommit: (v: string) => void;
  placeholder?: string;
}) {
  const [local, setLocal] = useState(value);
  return (
    <input
      value={local}
      onChange={(e) => setLocal(e.target.value)}
      onBlur={() => {
        if (local !== value) onCommit(local);
      }}
      placeholder={placeholder}
      className="w-full rounded-lg border border-[#e3e8ef] bg-white px-3.5 py-2.5 text-sm text-[#0c2747] outline-none focus:border-accent"
    />
  );
}

function DebouncedTextarea({
  value,
  onCommit,
  placeholder,
  rows = 2,
}: {
  value: string;
  onCommit: (v: string) => void;
  placeholder?: string;
  rows?: number;
}) {
  const [local, setLocal] = useState(value);
  return (
    <textarea
      value={local}
      onChange={(e) => setLocal(e.target.value)}
      onBlur={() => {
        if (local !== value) onCommit(local);
      }}
      placeholder={placeholder}
      rows={rows}
      className="w-full resize-none rounded-lg border border-[#e3e8ef] bg-white px-3.5 py-2.5 text-sm text-[#0c2747] outline-none focus:border-accent"
    />
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[10.5px] font-bold uppercase tracking-[.14em] text-[#6b7689]">{label}</label>
      {children}
    </div>
  );
}
