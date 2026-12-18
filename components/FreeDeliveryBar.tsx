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
    <div className="bg-sale px-4 py-2.5 text-white">
      <div className="mx-auto flex max-w-[760px] items-center justify-center gap-3">
        <span className="flex items-center gap-1.5 text-[13.5px] font-bold leading-tight sm:text-[15px]">
          <span className="relative flex h-2 w-2 flex-none" aria-hidden>
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
          </span>
          <span className="whitespace-nowrap">
            ফ্রি ডেলিভারি<span className="hidden sm:inline"> অফার</span> শেষ হচ্ছে
          </span>
        </span>
        <div className="flex items-center gap-1" role="timer" aria-label="অফার শেষ হতে বাকি সময়">
          <TimeBox value={two(h)} label="ঘণ্টা" />
          <span className="font-bold text-white/70">:</span>
          <TimeBox value={two(m)} label="মিনিট" />
          <span className="font-bold text-white/70">:</span>
          <TimeBox value={two(s)} label="সেকেন্ড" />
        </div>
      </div>
    </div>
  );
}

function TimeBox({ value, label }: { value: string; label: string }) {
  return (
    <span className="flex min-w-[38px] flex-col items-center rounded-md bg-sale-dark px-1.5 py-1 leading-none">
      <span className="text-[17px] font-extrabold tabular-nums">{value}</span>
      <span className="mt-0.5 text-[8.5px] font-semibold text-white/75">{label}</span>
    </span>
  );
}
