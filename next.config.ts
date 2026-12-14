import type { NextConfig } from "next";

// Static assets in /public that never change content without a filename change.
// One year, immutable: browsers and the CDN keep them and stop re-fetching on
// every crawler / repeat visit.
const IMMUTABLE = "public, max-age=31536000, immutable";

// TODO(styleeland): styleeland-logo.png, og.jpg, favicons and icons in /public (and app/favicon.ico) are generated placeholders. Replace with final brand artwork.
const staticAssets = [
  "styleeland-logo.png",
  "og.jpg",
  "favicon.ico",
  "favicon-16x16.png",
  "favicon-32x32.png",
  "apple-touch-icon.png",
  "icon-192.png",
  "icon-512.png",
];

const nextConfig: NextConfig = {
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

  async headers() {
    // Next already sets long-lived immutable caching on /_next/static/* itself,
    // so we only need to cover the /public assets it doesn't touch.
    return [
      {
        source: `/:path(${staticAssets.join("|")})`,
        headers: [{ key: "Cache-Control", value: IMMUTABLE }],
      },
    ];
  },
};

export default nextConfig;
