/**
 * Meta ParamBuilder wrapper (server-side).
 *
 * Thin layer over Meta's official `capi-param-builder-nodejs` SDK. It exists
 * to raise Event Match Quality on two fronts the hand-rolled cookie reading
 * could not cover:
 *
 *  - `fbc` coverage. The `_fbc` cookie only exists if the Pixel ran AND the
 *    visitor arrived on an ad click. If fbevents.js is blocked, slow, or the
 *    visitor converts on a later page, `_fbc` is missing and the click can't
 *    be attributed. ParamBuilder rebuilds `fbc` from the `fbclid` query
 *    parameter (and the referrer) in Meta's exact
 *    `fb.<subdomain_index>.<creation_time>.<fbclid>.<appendix>` format, so
 *    the click id survives even with no Pixel cookie at all.
 *  - `client_ip_address` quality. `x-forwarded-for` can lead with a private
 *    or proxy address (10.x, 192.168.x, CGNAT). Sending that actively hurts
 *    matching. ParamBuilder walks the chain and returns the first genuinely
 *    public IP, preferring IPv6, or null when there is none.
 *
 * It also appends Meta's 8-character appendix to each parameter, which is how
 * Meta measures the library's contribution to match quality.
 *
 * NOTE ON PHONE NUMBERS: the SDK's phone normaliser only strips non-digits
 * and leading zeros -- it never adds a country code. A Bangladeshi number
 * typed as `01712345678` would normalise to `1712345678` and hash to
 * something Meta cannot match. We therefore normalise to E.164
 * (`8801712345678`) OURSELVES first and hand the SDK an already-correct
 * number; see `toE164Bd`. With that pre-step the SDK reproduces the server's
 * previous hashes exactly for every input format we accept.
 */

import { forwardedFor } from "@/lib/visitorIp";
import "server-only";
import { ParamBuilder, PII_DATA_TYPE } from "capi-param-builder-nodejs";

/** Cookie names the Pixel uses, re-exported so callers don't re-type them. */
export const FBP_COOKIE = "_fbp";
export const FBC_COOKIE = "_fbc";

/** Parameters ParamBuilder derived from one request. */
export type DerivedParams = {
  /** Meta click id, from the `_fbc` cookie or rebuilt from `fbclid`. */
  fbc?: string;
  /** Meta browser id, from the `_fbp` cookie. */
  fbp?: string;
  /** First public IP in the forwarding chain (IPv6 preferred). */
  clientIpAddress?: string;
  /** `_fbc` value worth persisting because the Pixel had not set one. */
  fbcToPersist?: string;
};

function parseCookieHeader(header: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq < 1) continue;
    const name = part.slice(0, eq).trim();
    if (!name) continue;
    try {
      out[name] = decodeURIComponent(part.slice(eq + 1).trim());
    } catch {
      // A malformed %-escape must not take out the whole request.
      out[name] = part.slice(eq + 1).trim();
    }
  }
  return out;
}

/**
 * Run ParamBuilder over an incoming request. Never throws: any failure inside
 * the SDK degrades to reading the raw cookies, which is exactly the behaviour
 * we had before this module existed.
 */
export function deriveParams(req: Request, pageUrl?: string): DerivedParams {
  const cookies = parseCookieHeader(req.headers.get("cookie"));
  const rawFbp = cookies[FBP_COOKIE];
  const rawFbc = cookies[FBC_COOKIE];

  try {
    const url = new URL(req.url);

    // For an API relay the interesting `fbclid` sits on the PAGE the visitor
    // is on, not on the POST endpoint, so take the query string from the
    // forwarded page URL. Only the QUERY is borrowed -- the host always comes
    // from the real request, so a forged `pageUrl` can never influence the
    // cookie domain or the ETLD+1 calculation.
    let queryUrl = url;
    if (pageUrl) {
      try {
        queryUrl = new URL(pageUrl, url.origin);
      } catch {
        queryUrl = url;
      }
    }
    const queries: Record<string, string> = {};
    for (const [k, v] of queryUrl.searchParams.entries()) queries[k] = v;

    const builder = new ParamBuilder([url.hostname]);
    builder.processRequest(
      url.host,
      queries,
      cookies,
      req.headers.get("referer"),
      forwardedFor(req.headers), // the shopper, not Cloudflare
      null
    );

    const fbc = builder.getFbc() ?? undefined;
    const fbp = builder.getFbp() ?? undefined;
    const ip = builder.getClientIpAddress() ?? undefined;

    // IMPORTANT: when the visitor has no `_fbp` cookie the SDK MINTS a fresh
    // random one, on the assumption that the caller persists the cookie it
    // hands back. We deliberately do not write `_fbp` (the Pixel owns that
    // cookie), so a minted value would be different on every single request
    // -- the same person would look like a new browser each time, splitting
    // their identity instead of consolidating it. Only ever report an `fbp`
    // that came from a real, persistent cookie.
    const stableFbp = rawFbp ? fbp ?? rawFbp : undefined;

    return {
      fbc: fbc ?? rawFbc,
      fbp: stableFbp,
      clientIpAddress: ip,
      // Only worth writing when the Pixel has no `_fbc` of its own. We never
      // overwrite a cookie the Pixel set -- Meta's guidance is explicit that
      // `_fbc` must not be adjusted once it exists.
      fbcToPersist: !rawFbc && fbc ? fbc : undefined,
    };
  } catch {
    return { fbc: rawFbc, fbp: rawFbp };
  }
}

/* --------------------------------- hashing -------------------------------- */

/** One shared instance; hashing is stateless so this is safe to reuse. */
let hasher: ParamBuilder | null = null;
function piiHasher(): ParamBuilder {
  if (!hasher) hasher = new ParamBuilder([]);
  return hasher;
}

/**
 * Normalise a Bangladeshi phone number to E.164 digits (no `+`):
 * `8801XXXXXXXXX`. Must run BEFORE the SDK hashes it -- see the note at the
 * top of this file.
 */
export function toE164Bd(raw?: string | null): string | undefined {
  let d = (raw ?? "").replace(/\D/g, "");
  if (!d) return undefined;
  // Strip an international access prefix ("00880..." -> "880...").
  if (d.startsWith("00")) d = d.slice(2);
  // Already has the country code.
  if (d.startsWith("880")) return d;
  // National format "01712345678" -> "880" + "1712345678". The leading 0 is
  // the national trunk prefix and must be REPLACED by the country code, not
  // kept: "88" + "01712345678" yields a 12-digit number Meta cannot match.
  if (d.startsWith("0")) return "880" + d.slice(1);
  // Bare subscriber number "1712345678".
  if (d.length === 10) return "880" + d;
  return d;
}

/**
 * Normalise + SHA-256 a PII value through the SDK, so the value carries
 * Meta's appendix and uses Meta's own normalisation rules.
 */
export function hashPii(
  value: string | null | undefined,
  type: (typeof PII_DATA_TYPE)[keyof typeof PII_DATA_TYPE]
): string | undefined {
  const v = (value ?? "").trim();
  if (!v) return undefined;
  try {
    return piiHasher().getNormalizedAndHashedPII(v, type) ?? undefined;
  } catch {
    return undefined;
  }
}

export { PII_DATA_TYPE };

/** How long the Pixel keeps `_fbc`: 90 days, matching Meta's own cookie. */
export const FBC_MAX_AGE_SECONDS = 7776000;

/**
 * Options for writing an `_fbc` cookie that the Pixel and ParamBuilder will
 * both read back. Deliberately NOT httpOnly: fbevents.js reads `_fbc` from
 * document.cookie, and making it httpOnly would hide it from the Pixel.
 */
export function fbcCookieOptions(isProduction: boolean) {
  return {
    httpOnly: false,
    secure: isProduction,
    sameSite: "lax" as const,
    path: "/",
    maxAge: FBC_MAX_AGE_SECONDS,
  };
}
