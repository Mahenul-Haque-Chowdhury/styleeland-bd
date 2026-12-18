"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

// Rough swatch colours for common names; anything unknown (or "Mixed",
// "Black + Navy" combos) falls back to a split/neutral swatch.
const SWATCH: Record<string, string> = {
  black: "#111418",
  white: "#ffffff",
  "off white": "#f3efe6",
  red: "#c62f2f",
  blue: "#2f5fb3",
  "light blue": "#9cc0e6",
  "deep blue": "#1d3c7a",
  navy: "#1b2a4a",
  green: "#3d8a5a",
  olive: "#6b6b3a",
  khaki: "#8f7048",
  ash: "#a7a9ac",
  grey: "#8d9196",
  "heather grey": "#c6c8cc",
  pink: "#e79bb5",
  orange: "#e9853b",
  mustard: "#d1a22c",
  mauve: "#a77c95",
  buttercup: "#f2cf55",
  beige: "#e3c28c",
  "light green": "#b5c8b0",
  "light pink": "#f6c3de",
  "olive green": "#4a6630",
  "navy blue": "#111c40",
  "dusty rose": "#c4607c",
};

function swatchFor(name: string): string {
  const parts = name
    .toLowerCase()
    .split("+")
    .map((p) => SWATCH[p.trim()]);
  if (parts.length === 2 && parts[0] && parts[1]) return `linear-gradient(135deg, ${parts[0]} 50%, ${parts[1]} 50%)`;
  const one = SWATCH[name.toLowerCase().trim()] ?? Object.entries(SWATCH).find(([k]) => name.toLowerCase().startsWith(k))?.[1];
  return one ?? "conic-gradient(#c62f2f, #d1a22c, #3d8a5a, #2f5fb3, #a77c95, #c62f2f)";
}

/** Colour chips. With one colour it just shows it (nothing to choose). */
export function ColorPicker({
  colors,
  value,
  onChange,
  warn = false,
}: {
  colors: string[];
  value: string;
  onChange: (c: string) => void;
  warn?: boolean;
}) {
  if (colors.length === 0) return null;
  const single = colors.length === 1;

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-baseline justify-between">
        <span className="text-[14px] font-semibold text-ink">Colour</span>
        <span className={`text-xs font-bold tracking-[.04em] ${warn && !value ? "text-sale" : "text-muted-2"}`}>
          {single ? colors[0] : value ? value : "কালার সিলেক্ট করুন"}
        </span>
      </div>
      <div
        role={single ? undefined : "radiogroup"}
        aria-label="Colour"
        className={`flex flex-wrap gap-2 rounded-md p-1 transition-shadow ${warn && !value ? "ring-2 ring-sale ring-offset-2" : ""}`}
      >
        {colors.map((c) => {
          const on = single || value === c;
          return (
            <button
              key={c}
              type="button"
              role={single ? undefined : "radio"}
              aria-checked={single ? undefined : on}
              disabled={single}
              onClick={() => onChange(c)}
              className={`vs-pressable flex h-11 items-center gap-2 rounded pl-1.5 pr-4 text-[13.5px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-default ${
                on ? "bg-ink text-paper" : "bg-paper text-ink ring-1 ring-hairline-2 hover:ring-ink"
              }`}
            >
              <span
                aria-hidden
                className="h-8 w-8 flex-none rounded-full ring-1 ring-inset ring-black/10"
                style={{ background: swatchFor(c) }}
              />
              {c}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Parse the admin's CSV size chart: first line is the header. */
export function parseSizeChart(text: string): { head: string[]; rows: string[][] } | null {
  const lines = (text ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => l.split(",").map((c) => c.trim()));
  if (lines.length < 2) return null;
  const [head, ...rows] = lines;
  return { head, rows: rows.map((r) => head.map((_, i) => r[i] ?? "")) };
}

/** "Size chart" link that opens a modal table. Renders nothing without a chart. */
export function SizeChartButton({ chart, productName }: { chart: string; productName: string }) {
  const [open, setOpen] = useState(false);
  const data = parseSizeChart(chart);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!data) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink underline underline-offset-4 hover:underline"
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <path d="M3 8h18v8H3zM7 8v3M11 8v4M15 8v3M19 8v4" />
        </svg>
        Size chart · সাইজ চার্ট
      </button>
      {open &&
        createPortal(
          <div className="vs-fade-in fixed inset-0 z-[95] flex items-end justify-center bg-ink/55 sm:items-center" onClick={() => setOpen(false)}>
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Size chart for ${productName}`}
              onClick={(e) => e.stopPropagation()}
              className="vs-scale-in max-h-[88vh] w-full max-w-[560px] overflow-auto rounded-t-lg bg-white p-6 shadow-menu sm:rounded-md sm:p-7"
            >
              <div className="mb-5 flex items-start justify-between gap-4">
                <div>
                  <div className="eyebrow mb-1.5">Size chart</div>
                  <h2 className="m-0 font-display text-[22px] leading-tight text-ink">{productName}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close"
                  className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-paper text-xl leading-none text-muted hover:text-ink"
                >
                  ×
                </button>
              </div>
              <div className="overflow-x-auto rounded-md ring-1 ring-card-line">
                <table className="w-full border-collapse text-[13.5px]">
                  <thead>
                    <tr className="bg-ink text-paper">
                      {data.head.map((h) => (
                        <th key={h} className="whitespace-nowrap px-3.5 py-2.5 text-left font-semibold">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.rows.map((r, i) => (
                      <tr key={i} className="odd:bg-white even:bg-paper">
                        {r.map((c, j) => (
                          <td key={j} className={`whitespace-nowrap px-3.5 py-2.5 tabular-nums ${j === 0 ? "font-semibold text-ink" : "text-muted"}`}>
                            {c || "·"}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="m-0 mt-4 text-[12px] text-muted-2">Measurements in inches. Not sure? Message us on WhatsApp and we&apos;ll help you pick.</p>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
