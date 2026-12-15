"use client";

import { useAnimatedOpen } from "@/lib/useAnimatedOpen";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  danger = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const { mounted, closing } = useAnimatedOpen(open);

  if (!mounted) return null;

  return (
    <div
      className={`vs-backdrop fixed inset-0 z-100 flex items-center justify-center bg-black/60 p-5 ${closing ? "vs-closing" : ""}`}
      onClick={onCancel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`vs-modal-panel w-full max-w-[380px] rounded-2xl border border-[#e3e8ef] bg-white p-6 ${closing ? "vs-closing" : ""}`}
      >
        <h3 className="m-0 mb-2 text-base font-bold text-[#0c2747]">{title}</h3>
        {description && <p className="m-0 mb-5 text-sm text-[#6b7689]">{description}</p>}
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="vs-pressable flex-1 rounded-lg border border-[#D4D4D8] px-4 py-2.5 text-xs font-bold uppercase tracking-[.12em] text-[#4e5768] transition-colors hover:bg-[#f1f4f8]"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className={`vs-pressable flex-1 rounded-lg px-4 py-2.5 text-xs font-bold uppercase tracking-[.12em] text-[#0c2747] transition-colors ${
              danger ? "bg-rose-600 hover:bg-rose-600/85" : "bg-accent hover:bg-accent/85"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
