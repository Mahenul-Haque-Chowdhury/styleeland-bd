"use client";

import { useEffect, useState } from "react";

/**
 * Keeps an overlay mounted for a beat after `open` goes false so its
 * CSS exit transition can play, instead of vanishing instantly (React
 * unmounts have no exit-animation phase on their own).
 */
export function useAnimatedOpen(open: boolean, exitMs = 200) {
  const [mounted, setMounted] = useState(open);
  const [closing, setClosing] = useState(false);

  if (open && !mounted) {
    setMounted(true);
    setClosing(false);
  } else if (!open && mounted && !closing) {
    setClosing(true);
  }

  useEffect(() => {
    if (!closing) return;
    const id = setTimeout(() => {
      setMounted(false);
      setClosing(false);
    }, exitMs);
    return () => clearTimeout(id);
  }, [closing, exitMs]);

  return { mounted, closing };
}
