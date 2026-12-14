"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { scanForReveals } from "@/lib/scrollReveal";

/**
 * Mounted once in the root layout. Marks <html> as JS-ready (so the
 * no-JS CSS fallback in globals.css stops forcing [data-reveal]
 * elements visible) and (re)scans for reveal targets on every route
 * change, since Next's client-side navigation doesn't remount this
 * component or globals.css.
 */
export function ScrollRevealInit() {
  const pathname = usePathname();

  useEffect(() => {
    document.documentElement.classList.add("js-ready");
  }, []);

  useEffect(() => {
    // Run after paint so newly-rendered route content exists in the DOM.
    const id = requestAnimationFrame(() => scanForReveals());
    return () => cancelAnimationFrame(id);
  }, [pathname]);

  return null;
}
