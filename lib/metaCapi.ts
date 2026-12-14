/**
 * Server-side Meta Conversions API (CAPI) client.
 *
 * Sends events to `https://graph.facebook.com/<v>/<PIXEL_ID>/events` so Meta
 * receives a server copy of each action alongside the browser Pixel copy.
 * Matching the `event_id` between the two (see `lib/metaEvents.ts`) lets Meta
 * deduplicate them instead of double-counting.
 *
 * Config (both required, or every call no-ops):
 *   META_PIXEL_ID          - same id the Pixel uses
 *   META_CAPI_ACCESS_TOKEN - Events Manager > Settings > Conversions API >
 *                            Generate Access Token
 *   META_TEST_EVENT_CODE   - optional; set while using the Test Events tool
 *
 * All PII (email, phone, names, city, external_id) is SHA-256 hashed before
 * it leaves the process -- raw PII is never sent. Normalisation and hashing
 * are delegated to Meta's official ParamBuilder SDK via `lib/metaParams.ts`,
 * which also rebuilds a missing `fbc` from `fbclid` and picks a genuinely
 * public client IP. See that file for why phone numbers are pre-normalised
 * to E.164 before the SDK sees them.
 */

import "server-only";
import type { MetaEvent } from "./metaEvents";
import { deriveParams, hashPii, toE164Bd, PII_DATA_TYPE, type DerivedParams } from "./metaParams";

const API_VERSION = "v21.0";

export function capiConfigured(): boolean {
  return Boolean(process.env.META_PIXEL_ID && process.env.META_CAPI_ACCESS_TOKEN);
}

/* --------------------------------- hashing -------------------------------- */

/**
 * Normalise a BD phone to E.164 digits (no `+`, `8801XXXXXXXXX`) and hash it.
 * The E.164 step happens here, NOT in the SDK: the SDK's phone normaliser
 * only strips non-digits and leading zeros, so it would turn `01712345678`
 * into `1712345678` -- a number Meta cannot match to a user.
 */
function hashPhone(raw?: string | null): string | undefined {
  return hashPii(toE164Bd(raw), PII_DATA_TYPE.PHONE);
}

/* ---------------------------------- types --------------------------------- */

/** Raw (un-hashed) user signals gathered from the request + order form. */
export type CapiUserData = {
  /** Client IP, from x-forwarded-for. NOT hashed. */
  clientIpAddress?: string;
  /** Client User-Agent header. NOT hashed. */
  clientUserAgent?: string;
  /** `_fbp` cookie value, passed through from the browser. NOT hashed. */
  fbp?: string;
  /** `_fbc` cookie value (ad click id). NOT hashed. */
  fbc?: string;
  /** Raw phone -- hashed here. Primary identifier for BD COD orders. */
  phone?: string;
  /** Raw email -- hashed here. Often absent for COD. */
  email?: string;
  /** Raw first / last name -- hashed here. */
  firstName?: string;
  lastName?: string;
  /** Raw city -- hashed here. */
  city?: string;
  /** Stable id for the customer (we use the digits-only phone) -- hashed. */
  externalId?: string;
};

export type CapiEvent = {
  eventName: MetaEvent;
  eventId: string;
  /** Unix seconds. Defaults to now. */
  eventTime?: number;
  eventSourceUrl?: string;
  user: CapiUserData;
  /** value / currency / content_ids / content_type / num_items / ... */
  customData?: Record<string, unknown>;
};

/* --------------------------------- sending -------------------------------- */

function buildUserData(u: CapiUserData): Record<string, unknown> {
  // `external_id` must be the SAME string on both sides or the two copies of
  // an event describe two different users. The Pixel sends the E.164 phone
  // (see `mpSetUser`), so the server does too -- not the raw digits.
  const e164 = toE164Bd(u.phone);
  const out: Record<string, unknown> = {};

  if (u.clientIpAddress && u.clientIpAddress !== "unknown") out.client_ip_address = u.clientIpAddress;
  if (u.clientUserAgent) out.client_user_agent = u.clientUserAgent;
  if (u.fbp) out.fbp = u.fbp;
  if (u.fbc) out.fbc = u.fbc;

  const ph = hashPhone(u.phone);
  if (ph) out.ph = [ph];
  const em = hashPii(u.email, PII_DATA_TYPE.EMAIL);
  if (em) out.em = [em];
  const fn = hashPii(u.firstName, PII_DATA_TYPE.FIRST_NAME);
  if (fn) out.fn = [fn];
  const ln = hashPii(u.lastName, PII_DATA_TYPE.LAST_NAME);
  if (ln) out.ln = [ln];
  const ct = hashPii(u.city, PII_DATA_TYPE.CITY);
  if (ct) out.ct = [ct];
  // An externalId that IS the customer's phone gets the same E.164 treatment,
  // so an explicit `externalId: order.phone` can't drift from what the Pixel
  // sends (`mpSetUser` defaults external_id to the normalised phone).
  const rawExt = u.externalId?.trim();
  const extValue = rawExt ? (/^[\d\s+()-]+$/.test(rawExt) ? toE164Bd(rawExt) : rawExt) : e164;
  const ext = hashPii(extValue, PII_DATA_TYPE.EXTERNAL_ID);
  if (ext) out.external_id = [ext];
  const country = hashPii("bd", PII_DATA_TYPE.COUNTRY);
  if (country) out.country = [country];

  return out;
}

type CapiResult = { ok: boolean; status: number; body: unknown };

/**
 * Send one event to CAPI. Never throws -- returns a result so callers can
 * log failures without breaking the user-facing flow. No-ops (ok:false,
 * status:0) when unconfigured.
 */
export async function sendCapiEvent(event: CapiEvent): Promise<CapiResult> {
  if (!capiConfigured()) return { ok: false, status: 0, body: "capi_not_configured" };

  const pixelId = process.env.META_PIXEL_ID!;
  const token = process.env.META_CAPI_ACCESS_TOKEN!;
  const testCode = process.env.META_TEST_EVENT_CODE?.trim();

  const payload: Record<string, unknown> = {
    data: [
      {
        event_name: event.eventName,
        event_id: event.eventId,
        event_time: event.eventTime ?? Math.floor(Date.now() / 1000),
        action_source: "website",
        ...(event.eventSourceUrl ? { event_source_url: event.eventSourceUrl } : {}),
        user_data: buildUserData(event.user),
        ...(event.customData ? { custom_data: event.customData } : {}),
      },
    ],
    ...(testCode ? { test_event_code: testCode } : {}),
  };

  const url = `https://graph.facebook.com/${API_VERSION}/${pixelId}/events?access_token=${encodeURIComponent(token)}`;
  const body = JSON.stringify(payload);

  // A one-off network blip or a transient 5xx/429 from Meta would otherwise
  // permanently strand this event as browser-only (the Pixel copy already
  // sent), which is exactly the "server sending fewer events than browser"
  // coverage gap. Retry transient failures a couple of times with a short
  // backoff; never retry a 4xx (bad token / malformed payload -- retrying
  // that just delays the response for no benefit).
  const maxAttempts = 3;
  let lastResult: CapiResult = { ok: false, status: 0, body: null };

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });
      const responseBody = await res.json().catch(() => null);
      lastResult = { ok: res.ok, status: res.status, body: responseBody };

      if (res.ok) return lastResult;

      const transient = res.status === 429 || res.status >= 500;
      if (!transient || attempt === maxAttempts) {
        console.error(`[metaCapi] ${event.eventName} ${res.status}`, JSON.stringify(responseBody));
        return lastResult;
      }
    } catch (err) {
      lastResult = { ok: false, status: 0, body: String(err) };
      if (attempt === maxAttempts) {
        console.error(`[metaCapi] ${event.eventName} request failed`, err);
        return lastResult;
      }
    }
    await new Promise((r) => setTimeout(r, 300 * attempt));
  }

  return lastResult;
}

/* ------------------------------ request helpers -------------------------- */

/**
 * Like `capiUserFromRequest`, but also returns the raw ParamBuilder output so
 * a caller can act on `fbcToPersist` without deriving everything twice.
 */
export function capiUserFromRequestWithParams(
  req: Request,
  extra?: Partial<CapiUserData>,
  pageUrl?: string
): { user: CapiUserData; derived: DerivedParams } {
  // ParamBuilder reads the `_fbp` / `_fbc` cookies, rebuilds `fbc` from an
  // `fbclid` query parameter when the Pixel never wrote the cookie, and
  // returns the first PUBLIC address in the x-forwarded-for chain (a private
  // 10.x / 192.168.x hop would otherwise be sent and hurt matching).
  const derived = deriveParams(req, pageUrl);
  const ua = req.headers.get("user-agent") || undefined;
  return {
    // Values explicitly forwarded by the browser win, since they come
    // straight from the Pixel's own cookies; otherwise use what we derived.
    user: {
      clientIpAddress: derived.clientIpAddress,
      clientUserAgent: ua,
      ...extra,
      fbp: extra?.fbp || derived.fbp,
      fbc: extra?.fbc || derived.fbc,
    },
    derived,
  };
}

/** Pull client IP + UA + fbp/fbc cookies straight off an incoming request. */
export function capiUserFromRequest(
  req: Request,
  extra?: Partial<CapiUserData>,
  pageUrl?: string
): CapiUserData {
  return capiUserFromRequestWithParams(req, extra, pageUrl).user;
}
