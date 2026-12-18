/**
 * Client-side Meta Pixel helpers. `fbq` is injected by <MetaPixel>; every
 * helper no-ops safely if it isn't there yet (script still loading, pixel
 * disabled, or ad blocker).
 */

import { randomEventId, type MetaEvent } from "./metaEvents";

export type { MetaEvent } from "./metaEvents";
// `splitName` / `guessCity` moved to ./metaEvents so the SERVER can derive
// the same values for the same customer. Re-exported here so existing client
// imports keep working.
export { splitName, guessCity } from "./metaEvents";

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    __mpPixelId?: string;
  }
}

type Params = Record<string, unknown>;

/**
 * Advanced Matching fields we can supply for a Bangladesh COD store (no
 * email is collected). Meta's fbevents.js SHA-256-hashes these itself when
 * passed to `fbq('init', id, data)`; we pass them raw but normalised.
 */
export type MatchData = {
  ph?: string; // phone, digits only incl. country code -> 8801XXXXXXXXX
  fn?: string; // first name
  ln?: string; // last name
  ct?: string; // city
  country?: string; // 2-letter, e.g. "bd"
  external_id?: string; // stable id (we use the phone)
};

/**
 * Normalise a BD phone to E.164 digits (no `+`): `8801XXXXXXXXX`.
 *
 * The leading `0` of a national number ("01712345678") is the trunk prefix:
 * it is REPLACED by the "880" country code, never prefixed with "88". Getting
 * this wrong produces a 12-digit number that hashes to a value Meta cannot
 * match, and -- worse -- one that disagrees with the hash the server sends
 * for the same customer, which breaks the browser/server match entirely.
 *
 * Must stay in lockstep with `toE164Bd` in `lib/metaParams.ts`.
 */
function normPhone(raw: string): string {
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("880")) return d;
  if (d.startsWith("0")) return "880" + d.slice(1);
  if (d.length === 10) return "880" + d;
  return d;
}

function clean(s?: string): string | undefined {
  const v = (s ?? "").trim().toLowerCase();
  return v || undefined;
}

/**
 * Re-register the pixel with Advanced Matching data. Safe to call multiple
 * times -- each call refines the match for subsequent events. No-ops if the
 * pixel isn't loaded.
 */
export function mpSetUser(data: MatchData): void {
  if (typeof window === "undefined" || typeof window.fbq !== "function" || !window.__mpPixelId) return;
  const phone = data.ph ? normPhone(data.ph) : undefined;
  const payload: Record<string, string> = {};
  if (phone) {
    payload.ph = phone;
    payload.external_id = data.external_id ? data.external_id : phone;
  } else if (data.external_id) {
    payload.external_id = data.external_id;
  }
  const fn = clean(data.fn);
  const ln = clean(data.ln);
  const ct = clean(data.ct)?.replace(/\s+/g, "");
  const country = clean(data.country);
  if (fn) payload.fn = fn;
  if (ln) payload.ln = ln;
  if (ct) payload.ct = ct;
  if (country) payload.country = country;
  if (Object.keys(payload).length === 0) return;
  try {
    window.fbq("init", window.__mpPixelId, payload);
  } catch {
    // Third-party tracking must never prevent checkout.
  }
}

/**
 * Fire a Pixel event. Always attaches an `eventID` so the matching
 * server-side CAPI event can be deduplicated against it -- pass the SAME id
 * on both sides. If `eventID` is omitted a fresh one is generated and
 * returned, so a caller that also drives CAPI can reuse it:
 *
 *   const id = mpTrack("AddToCart", params);
 *   fetch("/api/meta/track", { body: JSON.stringify({ event: "AddToCart", eventId: id, ... }) });
 */
export function mpTrack(event: MetaEvent, params?: Params, eventID?: string): string {
  const id = eventID ?? randomEventId();
  if (typeof window === "undefined" || typeof window.fbq !== "function") return id;
  try {
    if (params) window.fbq("track", event, params, { eventID: id });
    else window.fbq("track", event, undefined, { eventID: id });
  } catch {
    // CAPI can still receive the event when the browser Pixel fails.
  }
  return id;
}

/** BDT is the store currency; Meta wants an ISO code + numeric value. */
export function money(value: number): Params {
  return { value: Number.isFinite(value) ? Math.round(value) : 0, currency: "BDT" };
}

/** Read a browser cookie by name (client only). */
export function readCookie(name: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  try {
    const m = document.cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
    return m ? decodeURIComponent(m[1]) : undefined;
  } catch {
    // Malformed ad cookies / restricted cookie access must not block an order.
    return undefined;
  }
}

/**
 * The Pixel's own cookies. `_fbp` is set on every Pixel load; `_fbc` only
 * exists after the visitor arrived via an ad click (`fbclid`). Forwarding
 * both to the server lets CAPI match the event to the same user, which is
 * the single biggest lever on Event Match Quality.
 */
export function fbCookies(): { fbp?: string; fbc?: string } {
  return { fbp: readCookie("_fbp"), fbc: readCookie("_fbc") };
}

/*
  Short-window de-dupe: skip an identical event on the same page fired again
  within a few seconds (fast back/forward, a Suspense re-mount, React strict
  mode). Keyed by event name + pathname; the query string is ignored.
*/
const RECENT_MS = 4000;
const recent = new Map<string, number>();

function firedRecently(event: MetaEvent): boolean {
  if (typeof window === "undefined") return false;
  const key = `${event}|${window.location.pathname}`;
  const now = Date.now();
  if (now - (recent.get(key) ?? 0) < RECENT_MS) return true;
  recent.set(key, now);
  if (recent.size > 40) {
    for (const [k, t] of recent) if (now - t > RECENT_MS) recent.delete(k);
  }
  return false;
}

/**
 * Fire a Pixel event AND relay a matching event to the server so CAPI sends
 * its own copy under the same `eventID` (Meta dedups the pair). Fire-and-
 * forget: a failed relay never blocks the UI. Use for PageView / AddToCart /
 * InitiateCheckout / ViewContent. Purchase is handled server-side directly
 * off the order row (see the orders API route).
 *
 * A no-op if the same event fired for this page in the last few seconds.
 */
export function mpTrackDedup(event: MetaEvent, params?: Params): string {
  if (firedRecently(event)) return "";
  const eventId = mpTrack(event, params);
  if (typeof window === "undefined") return eventId;
  try {
    const body = JSON.stringify({
      event,
      eventId,
      eventSourceUrl: window.location.href,
      customData: params ?? {},
      ...fbCookies(),
    });
    // keepalive so an in-flight relay survives a navigation (e.g. Buy Now).
    fetch("/api/meta/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // ignore -- Pixel event already fired
  }
  return eventId;
}
