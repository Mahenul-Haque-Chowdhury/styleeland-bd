// lib/imageOptimize.ts
// Server-side image optimisation for admin uploads. Next's image optimiser is
// off (next.config `unoptimized`, to keep Vercel edge usage down), so every
// upload is resized and re-encoded here once, and R2 + Cloudflare serve the
// small file directly.
import sharp from "sharp";

export type Variant = { suffix: string; buffer: Buffer };

import { MOBILE_SUFFIX, THUMB_SUFFIX } from "./heroImage";

export { mobileVariantUrl, variantUrls } from "./heroImage";

/**
 * Returns the main image plus any extra variants, all WebP.
 * - Hero banners (slot "hero-..."): 2400px wide for desktop, and a 3:4
 *   centre crop 1080px wide for phones (the carousel uses object-cover, so a
 *   wide image on a tall phone screen would otherwise be blurry).
 * - Everything else (products, categories): 1000px main + 600px "-t" thumbnail.
 */
export async function optimizeUpload(input: Buffer, slot: string): Promise<Variant[]> {
  // rotate() applies EXIF orientation; metadata is dropped by default.
  const base = sharp(input, { failOn: "none" }).rotate();
  const meta = await base.metadata();
  const w = meta.autoOrient?.width ?? meta.width ?? 0;
  const h = meta.autoOrient?.height ?? meta.height ?? 0;

  if (slot.startsWith("hero-")) {
    const main = await base
      .clone()
      .resize({ width: 2400, withoutEnlargement: true })
      .webp({ quality: 78, effort: 5 })
      .toBuffer();

    // 3:4 crop from the centre, as tall as the source allows.
    const cropH = h;
    const cropW = Math.min(w, Math.round((cropH * 3) / 4));
    const mobile = await base
      .clone()
      .extract({ left: Math.max(0, Math.round((w - cropW) / 2)), top: 0, width: cropW, height: cropH })
      .resize({ width: 1080, withoutEnlargement: true })
      .webp({ quality: 76, effort: 5 })
      .toBuffer();

    return [
      { suffix: "", buffer: main },
      { suffix: MOBILE_SUFFIX, buffer: mobile },
    ];
  }

  // Gallery shows at most ~520px wide, so 1000px stays sharp on 2x screens.
  const main = await base
    .clone()
    .resize({ width: 1000, height: 1000, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 72, effort: 6, smartSubsample: true })
    .toBuffer();
  // Cards are ~300px wide at most: 600px covers 2x screens.
  const thumb = await base
    .clone()
    .resize({ width: 600, height: 600, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 68, effort: 6, smartSubsample: true })
    .toBuffer();
  return [
    { suffix: "", buffer: main },
    { suffix: THUMB_SUFFIX, buffer: thumb },
  ];
}
