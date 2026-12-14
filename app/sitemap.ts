import type { MetadataRoute } from "next";
import { getAllProducts, getCategories, slugify } from "@/lib/products";

const siteUrl = "https://styleeland.com";

const staticRoutes = [
  "",
  "/shop",
  "/combo",
  "/about",
  "/contact",
  "/faq",
  "/privacy",
  "/returns",
  "/terms",
  "/track-order",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories] = await Promise.all([getAllProducts(), getCategories()]);

  const staticEntries: MetadataRoute.Sitemap = staticRoutes.map((path) => ({
    url: `${siteUrl}${path}`,
    lastModified: new Date(),
  }));

  const categoryEntries: MetadataRoute.Sitemap = categories.map((c) => ({
    url: `${siteUrl}/shop/${slugify(c.name)}`,
    lastModified: new Date(),
  }));

  const productEntries: MetadataRoute.Sitemap = products.map((p) => ({
    url: `${siteUrl}/product/${p.slot}`,
    lastModified: p.updatedAt,
  }));

  return [...staticEntries, ...categoryEntries, ...productEntries];
}
