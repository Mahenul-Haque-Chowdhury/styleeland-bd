"use client";

import { useRef, useState } from "react";
import { ProductDetails } from "@/components/ProductDetails";
import { plainToRichText, richTextToPlain } from "@/lib/richText";

const MAX = 6000;

const TEMPLATE = `[One short line about the product]
[Two or three sentences: who it is for and why it is good]

Why choose this?
✅ [Reason 1]
✅ [Reason 2]
✅ [Reason 3]

Details:
✅ Fabric: [fabric name]
✅ Fit: [regular / slim / loose]
✅ Wash: [how to wash]`;

/** Stored HTML -> what the box shows. Old bold tags become **bold**. */
const toText = (html: string) => richTextToPlain(html.replace(/<\/?(?:b|strong)>/gi, "**"));

/**
 * Plain text box with buttons for each kind of line, and a live preview that
 * is the store's own component, so what is shown here is what customers see.
 */
export function DescriptionEditor({
  value,
  sizes,
  onChange,
}: {
  value: string;
  sizes: string[];
  onChange: (html: string) => void;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState(() => toText(value));

  function change(next: string) {
    setText(next);
    onChange(plainToRichText(next));
  }

  /** Replace a range, then select part of it. execCommand keeps Ctrl+Z working. */
  function replace(start: number, end: number, insert: string, selectFrom = insert.length, selectTo = selectFrom) {
    const el = ref.current;
    if (!el || el.value.length - (end - start) + insert.length > MAX) return;
    el.focus();
    el.setSelectionRange(start, end);
    if (!document.execCommand("insertText", false, insert)) {
      el.setRangeText(insert, start, end, "end");
      change(el.value);
    }
    el.setSelectionRange(start + selectFrom, start + selectTo);
  }

  /** The full lines the selection touches. */
  function lines() {
    const el = ref.current!;
    const start = el.value.lastIndexOf("\n", el.selectionStart - 1) + 1;
    const nl = el.value.indexOf("\n", el.selectionEnd);
    const end = nl === -1 ? el.value.length : nl;
    return { start, end, body: el.value.slice(start, end) };
  }

  /** Put a sample on the current line if it is empty, else on a new one below. */
  function insertSample(sample: string, from: number, to: number) {
    const { start, end, body } = lines();
    if (body.trim()) replace(end, end, "\n" + sample, from + 1, to + 1);
    else replace(start, end, sample, from, to);
  }

  // Lines that are already something: a button then adds a new line below.
  const isHeading = (l: string) => /[:：?？]\**\s*$/.test(l);
  const isTick = (l: string) => /^\s*[✅✔]/u.test(l);

  function heading() {
    const { start, end, body } = lines();
    if (!body.trim()) return insertSample("Heading:", 0, 7);
    if (body.includes("\n") || isHeading(body) || isTick(body)) return replace(end, end, "\n\nHeading:", 2, 9);
    replace(start, end, body.trimEnd() + ":");
  }

  function ticks() {
    const { start, end, body } = lines();
    if (!body.trim() || (!body.includes("\n") && (isHeading(body) || isTick(body)))) return insertSample("✅ Point", 2, 7);
    replace(start, end, body.split("\n").map((l) => (!l.trim() || isTick(l) ? l : `✅ ${l.trim()}`)).join("\n"));
  }

  function bold() {
    const el = ref.current!;
    const picked = el.value.slice(el.selectionStart, el.selectionEnd);
    const word = picked.trim() || "bold text";
    if (word.includes("\n")) return;
    const lead = picked.length - picked.trimStart().length;
    const start = el.selectionStart + lead;
    replace(start, picked.trim() ? start + word.length : start, `**${word}**`, 2, 2 + word.length);
  }

  function template() {
    const el = ref.current!;
    const sizeLine = sizes.length >= 3 ? `\n\nAvailable Sizes:\n${sizes.join(" | ")}` : "";
    const body = TEMPLATE + sizeLine;
    const kept = el.value.trimEnd();
    const gap = kept ? "\n\n" : "";
    replace(kept.length, el.value.length, gap + body, gap.length, gap.length + body.indexOf("\n"));
  }

  const sizeSample = (sizes.length >= 3 ? sizes : ["M", "L", "XL"]).join(" | ");
  function add(kind: string) {
    if (kind === "Heading") heading();
    else if (kind === "Tick point") ticks();
    else if (kind === "Detail row") insertSample("✅ Name: value", 2, 6);
    else if (kind === "Size boxes") insertSample(sizeSample, sizeSample.length, sizeSample.length);
    else bold();
  }

  const tools = [
    { label: "Heading", hint: "Why choose this?" },
    { label: "Tick point", hint: "✅ Soft fabric" },
    { label: "Detail row", hint: "✅ Fabric: Cotton" },
    { label: "Size boxes", hint: "M | L | XL" },
    { label: "Bold", hint: "**text**" },
  ];

  return (
    <div className="overflow-hidden rounded-lg border border-[#e3e8ef]">
      <div className="flex flex-wrap gap-1.5 border-b border-[#e3e8ef] bg-[#f1f4f8] p-2" role="toolbar" aria-label="Add to description">
        {tools.map((t) => (
          <button
            key={t.label}
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => add(t.label)}
            className="rounded-md border border-[#D4D4D8] bg-white px-3 py-1.5 text-left hover:border-accent"
          >
            <span className="block text-[12.5px] font-bold text-[#0c2747]">{t.label}</span>
            <span className="block text-[11px] text-[#6b7689]">{t.hint}</span>
          </button>
        ))}
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={template}
          className="ml-auto rounded-md bg-[#0c2747] px-3.5 py-1.5 text-[12.5px] font-bold text-white hover:bg-[#003869]"
        >
          Insert ready format
        </button>
      </div>
      <textarea
        ref={ref}
        id="pf-description"
        value={text}
        onChange={(e) => change(e.target.value)}
        maxLength={MAX}
        rows={12}
        placeholder="Write or paste the description here. A normal paragraph is fine too."
        className="block w-full resize-y bg-white px-3.5 py-3 text-sm leading-relaxed text-[#0c2747] outline-none"
      />
      <div className="border-t border-[#e3e8ef] bg-[#f1f4f8] p-3">
        <p className="m-0 mb-2 text-[12.5px] font-bold text-[#0c2747]">
          Preview <span className="font-normal text-[#6b7689]">· customers will see this · কাস্টমার এভাবে দেখবে</span>
        </p>
        {text.trim() ? (
          <ProductDetails description={plainToRichText(text)} />
        ) : (
          <p className="m-0 rounded-md bg-white px-4 py-6 text-center text-[13px] text-[#6b7689]">
            Start writing and the finished design appears here.
          </p>
        )}
      </div>
    </div>
  );
}
