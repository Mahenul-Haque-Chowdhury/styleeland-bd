import { unstable_cache } from "next/cache";
import { prisma } from "./prisma";
import { colorImagesKey, parseColorImages, type ColorImages } from "./colorImages";
import type { Product as PrismaProduct } from "@prisma/client";

export type Product = PrismaProduct;

// Announcement bar. Keep these true: they must match checkout (fees in lib/deliveryZone.ts).
export const announcements = [
  "Cash on delivery all over Bangladesh",
  "Check your parcel before you pay",
  "Delivery Tk 70 inside Dhaka, Tk 120 outside",
];

// URL-safe slug: "Home & LifeStyle Accessories" -> "home-lifestyle-accessories",
// "Women's Denim" -> "womens-denim". Characters like & or ' would otherwise
// be percent-encoded by the router and never match a category.
export function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function safe<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch {
    return fallback;
  }
}

const CACHE_TAGS = ["products"];
// Product/category/group data changes only through the admin panel, which
// invalidates the "products" tag on every mutation (see app/api/admin/*).
// So the time-based fallback can be long -- it only matters if a tag
// invalidation is ever missed. Kept at a day to match the page-level
// `revalidate` and keep background regeneration (and its DB hits) rare.
const REVALIDATE_SECONDS = 86400;

const getProductsByGroupCached = unstable_cache(
  async (groupName: string): Promise<Product[]> =>
    safe(
      () => prisma.product.findMany({ where: { group: groupName, active: true }, orderBy: { sortOrder: "asc" } }),
      []
    ),
  ["get-products-by-group-v2"],
  { tags: CACHE_TAGS, revalidate: REVALIDATE_SECONDS }
);

export const getProductsGroupedByGroup = unstable_cache(
  async (): Promise<{ name: string; products: Product[] }[]> => {
    // One query for the groups + one for every active product, then group
    // in memory. The previous version fired N parallel product queries
    // (one per group) which, against the pgbouncer pool's small connection
    // limit, could exhaust it during a build and time out (P2024).
    const [groups, products] = await Promise.all([
      safe(() => prisma.group.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }), []),
      safe(
        () => prisma.product.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
        [] as Product[]
      ),
    ]);
    return groups
      .map((g) => ({ name: g.name, products: products.filter((p) => p.group === g.name) }))
      .filter((r) => r.products.length > 0);
  },
  ["get-products-grouped-by-group-v2"],
  { tags: CACHE_TAGS, revalidate: REVALIDATE_SECONDS }
);

const getAllProductsCached = unstable_cache(
  async (): Promise<Product[]> =>
    safe(
      () => prisma.product.findMany({ where: { active: true }, orderBy: [{ group: "asc" }, { sortOrder: "asc" }] }),
      []
    ),
  ["get-all-products-v2"],
  { tags: CACHE_TAGS, revalidate: REVALIDATE_SECONDS }
);

type CategoryRow = { slot: string; name: string; image: string | null; parent: string | null };

// Throws on a DB error (instead of returning []) so unstable_cache never
// stores an empty list: a cached [] would hide the header menu for a day
// after any database blip. The exported wrapper below catches the error.
const getCategoriesCached = unstable_cache(
  async (): Promise<CategoryRow[]> => {
    const categories = await prisma.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
    return categories.map((c) => ({
      slot: `cat-${slugify(c.name)}`,
      name: c.name,
      image: c.image,
      parent: c.parent ?? null,
    }));
  },
  ["get-categories-v3"],
  { tags: CACHE_TAGS, revalidate: REVALIDATE_SECONDS }
);

/** The shop is women-led: this department comes first in every menu and list. */
export const LEAD_DEPARTMENT = /^(women|ladies)\b/i;

function leadFirst<T>(rows: T[], isLead: (row: T) => boolean): T[] {
  return [...rows.filter(isLead), ...rows.filter((r) => !isLead(r))];
}

export async function getCategories(): Promise<CategoryRow[]> {
  const rows = await safe(getCategoriesCached, []);
  return leadFirst(rows, (c) => LEAD_DEPARTMENT.test(c.parent ?? c.name));
}

/** Names of every women's category, for telling women's products apart. */
export async function getLeadCategoryNames(): Promise<Set<string>> {
  const rows = await getCategories();
  return new Set(rows.filter((c) => LEAD_DEPARTMENT.test(c.parent ?? c.name)).map((c) => c.name));
}

/** Women's products first, otherwise keeping the given order. */
export async function sortLeadFirst(products: Product[]): Promise<Product[]> {
  const lead = await getLeadCategoryNames();
  return leadFirst(products, (p) => lead.has(p.cat));
}

export async function getAllProducts(): Promise<Product[]> {
  return sortLeadFirst(await getAllProductsCached());
}

export async function getProductsByGroup(groupName: string): Promise<Product[]> {
  return sortLeadFirst(await getProductsByGroupCached(groupName));
}

const FRONTEND_CACHE_TAGS = ["frontend"];

export type HeroSlideData = {
  id: string;
  image: string | null;
  eyebrow: string;
  title: string;
  copy: string;
  ctaLabel: string;
  ctaHref: string;
};

export const getHeroSlides = unstable_cache(
  // Deliberately NOT wrapped in safe(): a DB error here must throw, not
  // return []. unstable_cache never stores a thrown error, and ISR keeps
  // serving the last good page -- whereas a cached [] freezes an empty
  // hero into the CDN until the next revalidate.
  async (): Promise<HeroSlideData[]> => prisma.heroSlide.findMany({ orderBy: { sortOrder: "asc" } }),
  ["get-hero-slides"],
  { tags: FRONTEND_CACHE_TAGS, revalidate: REVALIDATE_SECONDS }
);

export const getSiteSetting = unstable_cache(
  async (key: string): Promise<string | null> => {
    const row = await safe(() => prisma.siteSetting.findUnique({ where: { key } }), null);
    return row?.value ?? null;
  },
  ["get-site-setting"],
  { tags: FRONTEND_CACHE_TAGS, revalidate: REVALIDATE_SECONDS }
);

// Throws on a DB error so an empty map is never cached for a day.
const getColorImagesCached = unstable_cache(
  async (productId: string): Promise<ColorImages> => {
    const row = await prisma.siteSetting.findUnique({ where: { key: colorImagesKey(productId) } });
    return parseColorImages(row?.value);
  },
  ["get-color-images"],
  { tags: CACHE_TAGS, revalidate: REVALIDATE_SECONDS }
);

/** Which photo shows each colour of a product (set in the admin). */
export async function getColorImages(productId: string): Promise<ColorImages> {
  return safe(() => getColorImagesCached(productId), {});
}

export const getGroups = unstable_cache(
  async (): Promise<string[]> => {
    const groups = await safe(
      () => prisma.group.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
      []
    );
    return groups.map((g) => g.name);
  },
  ["get-groups"],
  { tags: CACHE_TAGS, revalidate: REVALIDATE_SECONDS }
);

/**
 * Slots of every active product flagged for free delivery. Used by the cart
 * (a client component) which only knows its line items' slots -- see
 * /api/free-delivery and lib/freeDeliveryClient.ts.
 */
export const getFreeDeliverySlots = unstable_cache(
  async (): Promise<string[]> => {
    const rows = await safe(
      () => prisma.product.findMany({ where: { freeDelivery: true, active: true }, select: { slot: true } }),
      []
    );
    return rows.map((r) => r.slot);
  },
  ["get-free-delivery-slots"],
  { tags: CACHE_TAGS, revalidate: REVALIDATE_SECONDS }
);

/** True when this product qualifies for free delivery. */
export function productHasFreeDelivery(product: Product): boolean {
  return product.freeDelivery;
}

/** True when this product should show the countdown strip. */
export function productHasCountdown(product: Product): boolean {
  return product.countdownStrip;
}

export async function getProductsByCategory(categorySlug: string): Promise<Product[]> {
  const all = await getAllProducts();
  return all.filter((p) => slugify(p.cat) === categorySlug);
}

export async function getRelatedProducts(product: Product, limit = 4): Promise<Product[]> {
  const all = await getAllProducts();
  const others = all.filter((p) => p.slot !== product.slot);
  const sameCategory = others.filter((p) => p.cat === product.cat);
  if (sameCategory.length >= limit) return sameCategory.slice(0, limit);

  // Not enough products in the same category yet -- fill the rest with
  // other active products so this section reliably shows something
  // instead of only appearing once a category has several items.
  const usedSlots = new Set(sameCategory.map((p) => p.slot));
  const fallback = others.filter((p) => !usedSlots.has(p.slot));
  return [...sameCategory, ...fallback].slice(0, limit);
}

/**
 * Retry a transient DB failure (e.g. pgbouncer pool exhaustion under a burst
 * of ad-click traffic) a couple of times before giving up. Prisma/pg don't
 * retry connection acquisition themselves, and on Vercel bursty concurrent
 * invocations can momentarily exceed the pool -- without a retry that shows
 * up as an intermittent, self-healing 404 on paid ad landing pages.
 */
async function withRetry<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (i < attempts - 1) await new Promise((r) => setTimeout(r, 100 * (i + 1)));
    }
  }
  throw lastErr;
}

export const findProductBySlot = unstable_cache(
  // Deliberately NOT wrapped in safe(): this backs ad landing pages, and a
  // transient DB error here must throw, not get cached as `null`. A cached
  // `null` sends the next 24h (REVALIDATE_SECONDS) of paid ad traffic for
  // that slot to notFound() -- exactly what happened before -- until some
  // unrelated admin edit happens to bust the "products" tag. Genuine
  // not-found is indistinguishable from a transient failure at this layer,
  // so we let both throw (after retrying); the page's own error
  // boundary/500 is far cheaper than silently 404ing an ad landing page.
  async (slot: string): Promise<Product | null> =>
    withRetry(() => prisma.product.findUnique({ where: { slot } })),
  ["find-product-by-slot-v2"],
  { tags: CACHE_TAGS, revalidate: REVALIDATE_SECONDS }
);

export function priceToNumber(p: string): number {
  return parseInt(p.replace(/[^0-9]/g, ""), 10);
}

export function formatTk(n: number): string {
  return "Tk " + n.toLocaleString("en-US");
}
