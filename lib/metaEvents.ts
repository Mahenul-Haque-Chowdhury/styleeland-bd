/**
 * Shared Meta event helpers used by BOTH the client-side Pixel and the
 * server-side Conversions API (CAPI). The whole point of this file is the
 * `event_id`: Meta deduplicates a browser event against a server event only
 * when the two carry the SAME `event_id` for the SAME real-world action.
 *
 * Two strategies live here:
 *
 *  - `randomEventId()` for actions with no natural key (PageView, AddToCart,
 *    InitiateCheckout, ViewContent). The client generates one id, fires the
 *    Pixel with it, and forwards the same id to `/api/meta/track` so CAPI
 *    reuses it.
 *  - `purchaseEventId(ref)` for Purchase, which HAS a natural key (the order
 *    ref). Client and server both derive the id from the ref independently
 *    and still match -- no id needs to travel between them, so a Purchase is
 *    deduplicated even if the client-side "thank you" page never loads.
 */

/** Standard Meta events we emit. Keep in sync with the Pixel side. */
export type MetaEvent =
  | "PageView"
  | "ViewContent"
  | "AddToCart"
  | "InitiateCheckout"
  | "Purchase"
  | "Contact"
  // Custom, server-only: sent when an admin confirms a COD order, so ads can
  // optimise on orders that did not get cancelled (see admin orders route).
  | "ConfirmedPurchase";

/** A fresh dedup key for one user action. Falls back for old browsers. */
export function randomEventId(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
    // fall through
  }
  return `evt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Deterministic dedup key for a Purchase, derived from the order ref. The
 * client (order confirmation page) and the server (order-creation route)
 * both call this and get the same string, so Meta collapses the two into
 * one event without any id being passed between them.
 */
export function purchaseEventId(orderRef: string): string {
  return `purchase_${String(orderRef).trim()}`;
}

/** Dedup key for the server-only ConfirmedPurchase: one per order ref. */
export function confirmedPurchaseEventId(orderRef: string): string {
  return `confirmed_${String(orderRef).trim()}`;
}

/**
 * Best-effort city extraction from a free-text Bangladeshi address.
 *
 * Meta's `ct` match key expects a CITY, not a street address. Hashing a whole
 * address ("House 12, Road 5, Dhanmondi, Dhaka-1209") produces a value that
 * matches nothing, so we pull a recognised city out of the text and hash only
 * that. Returns undefined when no known city appears, which is strictly
 * better than sending an unmatchable hash.
 *
 * Lives here (rather than in the Pixel or CAPI module) because BOTH the
 * browser and the server must derive the SAME city string for the same
 * customer -- otherwise the two copies of an event disagree.
 */
export function guessCity(addr: string): string | undefined {
  const a = (addr ?? "").toLowerCase();
  const known = [
    "dhaka", "chattogram", "chittagong", "sylhet", "khulna", "rajshahi", "barisal",
    "barishal", "rangpur", "mymensingh", "cumilla", "comilla", "narayanganj", "gazipur",
    "cox's bazar", "coxs bazar", "jashore", "jessore", "bogura", "bogra", "dinajpur", "tangail",
  ];
  const hit = known.find((c) => a.includes(c));
  return hit ? hit.replace(/[^a-z]/g, "") : undefined;
}

/** Split a full name into first / last for Meta's `fn` / `ln` match keys. */
export function splitName(full: string): { fn?: string; ln?: string } {
  const parts = (full ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return {};
  if (parts.length === 1) return { fn: parts[0] };
  return { fn: parts[0], ln: parts.slice(1).join(" ") };
}
