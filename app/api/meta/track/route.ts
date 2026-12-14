import { NextRequest, NextResponse } from "next/server";
import { rateLimit, clientIp } from "@/lib/rateLimit";
import { sendCapiEvent, capiUserFromRequestWithParams, capiConfigured } from "@/lib/metaCapi";
import { fbcCookieOptions, FBC_COOKIE } from "@/lib/metaParams";
import type { MetaEvent } from "@/lib/metaEvents";

/**
 * Browser -> server relay for Pixel events that have no natural dedup key
 * (PageView, ViewContent, AddToCart, InitiateCheckout). The client fires the
 * Pixel with a random `eventID` and posts the same id here; we forward it to
 * the Conversions API so Meta collapses the browser + server copies into one.
 *
 * Purchase does NOT come through here -- it's sent straight from the
 * order-creation route off real order data, keyed on the order ref.
 */

const RELAYABLE = new Set<MetaEvent>([
  "PageView",
  "ViewContent",
  "AddToCart",
  "InitiateCheckout",
  "Contact",
]);

type Body = {
  event?: string;
  eventId?: string;
  eventSourceUrl?: string;
  customData?: Record<string, unknown>;
  fbp?: string;
  fbc?: string;
};

export async function POST(req: NextRequest) {
  if (!capiConfigured()) return NextResponse.json({ ok: false, skipped: "not_configured" });

  // Generous limit: PageView fires on every route change.
  if (!(await rateLimit(`meta-track:${clientIp(req)}`, 120, 60_000))) {
    return NextResponse.json({ ok: false, skipped: "rate_limited" }, { status: 429 });
  }

  let body: Body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "bad_body" }, { status: 400 });
  }

  const event = body.event as MetaEvent | undefined;
  if (!event || !RELAYABLE.has(event) || !body.eventId) {
    return NextResponse.json({ ok: false, error: "bad_event" }, { status: 400 });
  }

  // The page URL carries the `fbclid` on an ad-click landing; pass it so a
  // missing `_fbc` can be rebuilt from it.
  const pageUrl = typeof body.eventSourceUrl === "string" ? body.eventSourceUrl : undefined;
  const { user, derived } = capiUserFromRequestWithParams(req, { fbp: body.fbp, fbc: body.fbc }, pageUrl);

  const result = await sendCapiEvent({
    eventName: event,
    eventId: body.eventId,
    eventSourceUrl: body.eventSourceUrl,
    user,
    customData: sanitizeCustomData(body.customData),
  });

  const res = NextResponse.json({ ok: result.ok });

  // Persist a rebuilt `_fbc` so the ad click still attributes when the
  // customer converts on a later page whose URL has no `fbclid`. Only ever
  // written when neither the Pixel nor a previous request left one -- an
  // existing `_fbc` is never overwritten (Meta's guidance is explicit).
  if (!body.fbc && derived.fbcToPersist) {
    res.cookies.set(FBC_COOKIE, derived.fbcToPersist, fbcCookieOptions(process.env.NODE_ENV === "production"));
  }

  return res;
}

/** Keep only the parameters Meta expects on these events; drop anything odd. */
function sanitizeCustomData(input?: Record<string, unknown>): Record<string, unknown> | undefined {
  if (!input || typeof input !== "object") return undefined;
  const allow = new Set([
    "value",
    "currency",
    "content_ids",
    "content_name",
    "content_type",
    "content_category",
    "contents",
    "num_items",
    "search_string",
    "channel",
    "source",
  ]);
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input)) {
    if (allow.has(k)) out[k] = v;
  }
  return Object.keys(out).length ? out : undefined;
}
