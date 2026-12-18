// lib/heroImage.ts
// Browser-safe helpers (no sharp import) for the size variants that
// lib/imageOptimize.ts writes next to each admin upload:
//   products/hero-<id>-<ts>.webp   + -m.webp  (phone crop of a hero banner)
//   products/<slot>-<ts>.webp      + -t.webp  (600px card thumbnail)
// Older or external URLs have no variants, so the helpers return them as-is.
export const MOBILE_SUFFIX = "-m";
export const THUMB_SUFFIX = "-t";

const UPLOAD = /\/products\/[^/]+-\d{13}\.webp$/;

export function mobileVariantUrl(url: string): string | null {
  return UPLOAD.test(url) && /\/products\/hero-/.test(url) ? url.replace(/\.webp$/, `${MOBILE_SUFFIX}.webp`) : null;
}

/** Small copy for cards, search results, cart and thumbnail strips. */
export function thumbUrl<T extends string | null | undefined>(url: T): T {
  if (!url || !UPLOAD.test(url) || /\/products\/hero-/.test(url)) return url;
  return url.replace(/\.webp$/, `${THUMB_SUFFIX}.webp`) as T;
}

/** Every extra file stored for an upload, for clean-up on delete. */
export function variantUrls(url: string): string[] {
  const out: string[] = [];
  const m = mobileVariantUrl(url);
  if (m) out.push(m);
  const t = thumbUrl(url);
  if (t !== url) out.push(t);
  return out;
}
