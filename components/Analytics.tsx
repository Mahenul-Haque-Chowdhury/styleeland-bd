"use client";

import { useEffect } from "react";
import Script from "next/script";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * GA4 (gtag.js) loader. The measurement id is passed in from the root layout
 * (a Server Component reading a plain, non-public env var) so no NEXT_PUBLIC_
 * variable is needed. Pass an empty id to disable (e.g. local dev). Not loaded
 * on the admin panel.
 *
 * gtag sends the first page_view itself; App Router client navigations are not
 * full page loads, so a manual `page_view` is sent on pathname/query changes.
 */

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

export function Analytics({ gaId }: { gaId?: string }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const disabled = !gaId || pathname.startsWith("/management");

  useEffect(() => {
    if (disabled || typeof window.gtag !== "function") return;
    const qs = searchParams.toString();
    window.gtag("event", "page_view", {
      page_path: qs ? `${pathname}?${qs}` : pathname,
      page_location: window.location.href,
      page_title: document.title,
    });
  }, [pathname, searchParams, disabled]);

  if (disabled) return null;

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
        strategy="afterInteractive"
      />
      <Script id="ga4-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${gaId}', { send_page_view: true });
        `}
      </Script>
    </>
  );
}
