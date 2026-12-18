// lib/heroImage.ts
// Browser-safe helper (no sharp import): hero uploads store a phone crop next
// to the main file, x.webp -> x-m.webp (written by lib/imageOptimize.ts).
export const MOBILE_SUFFIX = "-m";

export function mobileVariantUrl(url: string): string | null {
  return /\/hero-[^/]+\.webp$/.test(url) && !url.endsWith(`${MOBILE_SUFFIX}.webp`)
    ? url.replace(/\.webp$/, `${MOBILE_SUFFIX}.webp`)
    : null;
}
