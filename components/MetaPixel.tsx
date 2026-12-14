"use client";

import { useEffect, useRef } from "react";
import Script from "next/script";
import { usePathname, useSearchParams } from "next/navigation";
import { mpTrack } from "@/lib/metaPixel";

/**
 * Meta Pixel loader. The id is passed from the root layout (server) reading a
 * plain META_PIXEL_ID env var, so no NEXT_PUBLIC_ prefix is needed. Not loaded
 * on the admin panel.
 *
 * App Router client navigations are not full page loads, so every PageView
 * (including the first) is fired from the effect below via `mpTrackDedup`,
 * which attaches a shared `eventID` and relays a matching event to the
 * Conversions API. The inline snippet deliberately does NOT fire its own
 * PageView, so there is exactly one PageView per view and it is always
 * deduplicable against its server copy.
 */
export function MetaPixel({ pixelId }: { pixelId?: string }) {
  const pathname = usePathname();
  // A stable string, not the URLSearchParams object, so one navigation can't
  // fire the effect twice.
  const search = useSearchParams().toString();
  const disabled = !pixelId || pathname.startsWith("/management");
  // The URL a PageView was already sent for, so a single view never sends
  // two (strict-mode double effect, re-mount, or the retry firing late).
  const sentFor = useRef<string | null>(null);

  useEffect(() => {
    if (disabled) return;
    // The Pixel script loads `afterInteractive`, so on the very first view
    // `fbq` may not be ready when this effect first runs. `fbq` queues calls
    // once its stub exists; if even the stub isn't up yet, retry briefly.
    // searchParams is included so a query-only change (e.g. filters) still
    // registers as a page view.
    // Browser-only PageView (no CAPI relay): a server copy per page view was
    // one Vercel function call per view, the biggest share of our Hobby-plan
    // usage, for an event Meta barely uses for optimisation.
    const url = `${pathname}?${search}`;
    if (sentFor.current === url) return;
    const fire = () => {
      if (sentFor.current === url) return;
      sentFor.current = url;
      mpTrack("PageView");
    };
    if (typeof window.fbq === "function") {
      fire();
      return;
    }
    let tries = 0;
    const t = setInterval(() => {
      if (typeof window.fbq === "function" || tries++ > 20) {
        clearInterval(t);
        fire();
      }
    }, 150);
    return () => clearInterval(t);
  }, [pathname, search, disabled]);

  if (disabled) return null;

  return (
    <>
      <Script id="meta-pixel" strategy="afterInteractive">
        {`
          !function(f,b,e,v,n,t,s)
          {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
          n.callMethod.apply(n,arguments):n.queue.push(arguments)};
          if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
          n.queue=[];t=b.createElement(e);t.async=!0;
          t.src=v;s=b.getElementsByTagName(e)[0];
          s.parentNode.insertBefore(t,s)}(window, document,'script',
          'https://connect.facebook.net/en_US/fbevents.js');
          window.__mpPixelId = '${pixelId}';
          fbq('init', '${pixelId}', { country: 'bd' });
        `}
      </Script>
      <noscript>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          height="1"
          width="1"
          style={{ display: "none" }}
          alt=""
          src={`https://www.facebook.com/tr?id=${pixelId}&ev=PageView&noscript=1`}
        />
      </noscript>
    </>
  );
}
