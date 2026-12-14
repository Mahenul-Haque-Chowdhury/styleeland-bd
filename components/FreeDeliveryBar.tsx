"use client";

import { useEffect, useState } from "react";

// Evergreen per-visitor countdown. First visit sets a deadline ~5h out
// (plus a little jitter so it doesn't look synthetic); it persists in
// localStorage so a refresh or variant switch keeps the same clock, and
// silently restarts when it runs out.
const KEY = "styleeland-freedeliv-deadline";
const WINDOW_MS = 5 * 60 * 60 * 1000; // 5 hours
const JITTER_MS = 40 * 60 * 1000; // up to 40 min

function freshDeadline(): number {
  return Date.now() + WINDOW_MS + Math.floor(Math.random() * JITTER_MS);
}

function loadDeadline(): number {
  try {
    const raw = localStorage.getItem(KEY);
    const n = raw ? parseInt(raw, 10) : NaN;
    if (Number.isFinite(n) && n > Date.now()) return n;
  } catch {
    // ignore
  }
  const d = freshDeadline();
  try {
    localStorage.setItem(KEY, String(d));
  } catch {
    // ignore
  }
  return d;
}

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

/** Two digits, Bangla numerals. */
function two(n: number) {
  return n
    .toString()
    .padStart(2, "0")
    .split("")
    .map((d) => BN_DIGITS[Number(d)] ?? d)
    .join("");
}

export function FreeDeliveryBar() {
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    let deadline = loadDeadline();
    const tick = () => {
      let left = deadline - Date.now();
      if (left <= 0) {
        deadline = freshDeadline();
        try {
          localStorage.setItem(KEY, String(deadline));
        } catch {
          // ignore
        }
        left = deadline - Date.now();
      }
      setRemaining(left);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  // Render nothing until the client clock is known -> no hydration mismatch.
  if (remaining === null) return null;

  const totalSec = Math.floor(remaining / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;

  return (
    <div className="flex flex-col items-center gap-2 border-y border-accent/25 bg-accent/10 px-4 py-3 text-center">
      <span className="text-base font-extrabold text-accent sm:text-lg">
        🚚 ফ্রি ডেলিভারি অফার শেষ হচ্ছে
      </span>
      <div className="flex items-end gap-2">
        <TimeBox value={two(h)} label="ঘণ্টা" />
        <span className="pb-4 font-mono text-2xl font-extrabold text-ink/40 sm:text-3xl">:</span>
        <TimeBox value={two(m)} label="মিনিট" />
        <span className="pb-4 font-mono text-2xl font-extrabold text-ink/40 sm:text-3xl">:</span>
        <TimeBox value={two(s)} label="সেকেন্ড" />
      </div>
    </div>
  );
}

function TimeBox({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="min-w-[2.6ch] rounded-md bg-ink px-2 py-1.5 font-mono text-2xl font-extrabold tabular-nums text-white sm:text-3xl">
        {value}
      </span>
      <span className="text-[10px] font-semibold uppercase tracking-wide text-ink/55">{label}</span>
    </div>
  );
}
