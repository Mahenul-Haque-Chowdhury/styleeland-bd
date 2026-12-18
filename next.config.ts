import type { NextConfig } from "next";
import legacyProductSlots from "./data/legacy-product-slots.json";

// Static assets in /public that never change content without a filename change.
// One year, immutable: browsers and the CDN keep them and stop re-fetching on
// every crawler / repeat visit.
const IMMUTABLE = "public, max-age=31536000, immutable";

// Brand icons are generated from assets/brand/badge.png by scripts/make-icons.mjs.
const staticAssets = [
  "og.jpg",
  "styleeland-badge.png",
  "icon-maskable-512.png",
  "favicon.ico",
  "favicon-16x16.png",
  "favicon-32x32.png",
  "apple-touch-icon.png",
  "icon-192.png",
  "icon-512.png",
];

const nextConfig: NextConfig = {
  // Fewer files per page view: Vercel's Hobby plan caps CDN requests. CSS is
  // inlined into the HTML, and each page's JavaScript is merged into a few
  // files, weighted to the pages where ad visits start. Both are experimental
  // Next options: re-test the storefront after a Next upgrade.
  experimental: {
    inlineCss: true,
    turbopackChunking: {
      maxChunkCountPerGroup: 1,
      minChunkSize: 1_000_000,
      maxMergeChunkSize: 1_000_000,
      requestCost: 1_000_000,
      firstPageLoadPriority: 0.9,
      priorityRoutes: [/^\/lp\//, /^\/$/, /^\/product\//, /^\/shop/, /^\/cart/],
    },
  },

  images: {
    // Serve images straight from R2/Cloudflare instead of routing every one
    // through Vercel's /_next/image optimizer. Each optimized variant (per
    // width, per format) was a separate Vercel edge request: a single
    // storefront page with a product grid generated 100+ of them, which is
    // what drove monthly edge requests past the Hobby 1M allowance even
    // though real page views are a small fraction of that. R2 egress is free
    // and Cloudflare CDN-caches the originals, so `unoptimized` moves that
    // load off Vercel entirely.
    unoptimized: true,
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    qualities: [50, 75, 90],
    remotePatterns: [
      { protocol: "https", hostname: "**.r2.dev" },
      { protocol: "https", hostname: "**.r2.cloudflarestorage.com" },
      ...(process.env.R2_PUBLIC_URL
        ? [
            {
              protocol: "https" as const,
              hostname: new URL(process.env.R2_PUBLIC_URL).hostname,
            },
          ]
        : []),
    ],
  },

  // Old styleeland.com served products at the root (/vneck-tee). Send those
  // links, and any /product/<old-id>, to the new standard slots (/product/p1).
  async redirects() {
    return Object.entries(legacyProductSlots as Record<string, string>).flatMap(([oldId, slot]) => [
      { source: `/${oldId}`, destination: `/product/${slot}`, permanent: true },
      // Skip when the old id already equals the new slot ("p5"): that rule would loop.
      ...(oldId === slot ? [] : [{ source: `/product/${oldId}`, destination: `/product/${slot}`, permanent: true }]),
      ...(oldId === slot ? [] : [{ source: `/lp/${oldId}`, destination: `/lp/${slot}`, permanent: true }]),
    ]);
  },

  async headers() {
    // Next already sets long-lived immutable caching on /_next/static/* itself,
    // so we only need to cover the /public assets it doesn't touch.
    return [
      {
        source: `/:path(${staticAssets.join("|")})`,
        headers: [{ key: "Cache-Control", value: IMMUTABLE }],
      },
      {
        source: "/categories/:file",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }],
      },
    ];
  },
};

export default nextConfig;
