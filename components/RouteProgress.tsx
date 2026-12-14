"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Slim top-of-page bar shown briefly on every client-side route change,
 * so navigation gives instant feedback instead of feeling static while
 * the next page's server data loads. Purely cosmetic (indeterminate
 * sweep, not a real load percentage) and skips the very first paint.
 */
export function RouteProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [visible, setVisible] = useState(false);
  const firstRun = useRef(true);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    setVisible(true);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    // The pathname/search-params effect itself only fires once navigation
    // has already committed, so there's no real "in flight" signal to hook --
    // hold the bar for a short beat so it reads as feedback, not a flicker.
    hideTimer.current = setTimeout(() => setVisible(false), 500);
    return () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, [pathname, searchParams]);

  if (!visible) return null;
  return <div className="vs-route-progress" aria-hidden="true" />;
}
