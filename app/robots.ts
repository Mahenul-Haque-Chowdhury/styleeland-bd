import type { MetadataRoute } from "next";

const siteUrl = "https://styleeland.com";

// AI scrapers and aggressive commercial crawlers that ignore crawl-rate and
// hammer every asset. They add no SEO value for a storefront, so block them.
const blockedBots = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "CCBot",
  "ClaudeBot",
  "anthropic-ai",
  "Claude-Web",
  "Google-Extended",
  "Bytespider",
  "Amazonbot",
  "meta-externalagent",
  "FacebookBot",
  "PerplexityBot",
  "Applebot-Extended",
  "Diffbot",
  "ImagesiftBot",
  "DataForSeoBot",
  "AhrefsBot",
  "SemrushBot",
  "MJ12bot",
  "DotBot",
  "PetalBot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // /_next/image and /_next/data are per-request server work, not content
        // worth indexing, so keep crawlers off them so a crawl can't multiply
        // into tens of thousands of edge requests.
        disallow: ["/management", "/management/", "/api/", "/_next/image", "/_next/data"],
      },
      {
        userAgent: blockedBots,
        disallow: "/",
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
