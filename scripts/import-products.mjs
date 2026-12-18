// Import products from the old site's export (data/legacy/styleeland-export.json).
// Images are deliberately NOT imported: they will be replaced with new photos.
// Safe to re-run: upserts by slot, and never touches image fields on update.
import { PrismaClient } from "@prisma/client";
import fs from "node:fs";

const prisma = new PrismaClient();
const data = JSON.parse(fs.readFileSync("data/legacy/styleeland-export.json", "utf8"));

// Old category ids -> category names in this database.
const CAT = {
  "women-tshirt": "Women's Tee Shirt",
  "men-socks": "Socks",
  "men-lungi": "Lungi",
  "home-lifestyle-acces": "Home & LifeStyle Accessories",
  "women-jeans-denim": "Women's Denim",
  "women-formal": "Women's Formal",
  "women-dresses": "Sleeping Wear",
  "women-blazer": "Women's Blazer",
  "women-shorts": "Women's Shorts",
  "women-tanks": "Women's Tank Top",
  "men-joggers": "Joggers",
};
const GROUPS = ["Best Seller", "New Arrival", "Combo Offers"];
// Product URLs are built from the product name ("/product/check-lungi").
// Earlier slots (the old site's ids, then p1..pN) are kept in
// data/legacy-product-slots.json so next.config.ts can redirect them.
const slugify = (t) =>
  t.toLowerCase().replace(/['\u2019]/g, "").replace(/\+/g, " ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const redirects = {};
const bestsellers = new Set(data.bestsellers?.ids ?? []);
// The old site's copy uses em/en dashes ("Socks — 1 Box"); the new site uses
// commas instead. Line breaks are kept.
const clean = (t) => (t ?? "").replace(/[ \t]*[\u2014\u2013][ \t]*/g, ", ").replace(/,\s*,/g, ",").trim();
// Per-product copy fixes on top of the export (keyed by old id).
const NAME_FIX = {
  "lounge-shorts-multic": "Ladies Lounge Shorts, Mixed Colours",
  "men-lungi-combo": "Premium Lungi, Black + White 2 pcs Combo",
  "men-premium-lungi": "Premium Lungi",
  p5: "Tea Maker",
};
// Slots a product had before a rename: still redirected, and renamed in place.
const OLD_SLOTS = { p5: ["tee-maker"] };
const DESC_FIX = { "lounge-shorts-multic": [["in one shot, black,", "in one shot: black,"]] };
const tk = (n) => "Tk " + Number(n).toLocaleString("en-US");

const known = new Set((await prisma.category.findMany({ select: { name: true } })).map((c) => c.name));

for (const [i, name] of GROUPS.entries()) {
  await prisma.group.upsert({ where: { name }, update: { sortOrder: i }, create: { name, sortOrder: i } });
}

let n = 0;
for (const [i, p] of data.products.entries()) {
  const cat = CAT[p.cat];
  if (!cat || !known.has(cat)) throw new Error(`No category mapping for ${p.id} (${p.cat})`);
  const price = Number(p.price);
  const was = Number(p.oldPrice) > price ? Number(p.oldPrice) : price;
  const off = was > price ? `-${Math.round(((was - price) / was) * 100)}%` : "";
  const group = bestsellers.has(p.id) ? "Best Seller" : /combo/i.test(p.badge || "") ? "Combo Offers" : "New Arrival";
  const sizes = (p.sizes ?? []).map(String);
  const outOfStockSizes = p.sizeStock ? sizes.filter((s) => Number(p.sizeStock[s] ?? 1) <= 0) : [];

  const fields = {
    group,
    cat,
    name: NAME_FIX[p.id] ?? clean(p.name),
    price: tk(price),
    was: tk(was),
    off,
    description: (DESC_FIX[p.id] ?? []).reduce((t, [a, b]) => t.replace(a, b), clean(p.desc)),
    sizes,
    outOfStockSizes,
    // The export's size charts are mostly empty/garbled cells, so they are
    // not imported: add real ones in the admin (Size chart field).
    colors: (p.colors ?? []).map((c) => clean(String(c))).filter(Boolean),
    active: p.inStock !== false,
    sortOrder: i,
  };
  const slot = slugify(fields.name);
  const previous = [p.id, `p${i + 1}`, ...(OLD_SLOTS[p.id] ?? [])].filter((s) => s !== slot);
  if (Object.values(redirects).includes(slot)) throw new Error(`Duplicate slot ${slot}`);
  for (const old of previous) redirects[old] = slot;
  // Rows imported earlier still carry an old slot: rename them in place.
  await prisma.product.updateMany({ where: { slot: { in: previous } }, data: { slot } });
  await prisma.product.upsert({
    where: { slot },
    update: fields,
    create: { slot, ...fields, image: null, images: [] },
  });
  n++;
  console.log(`${slot.padEnd(4)} ${group.padEnd(12)} ${cat.padEnd(30)} (was ${p.id})`);
}
fs.writeFileSync("data/legacy-product-slots.json", JSON.stringify(redirects, null, 2) + "\n");
console.log(`\nimported ${n} products, total in DB: ${await prisma.product.count()}`);
await prisma.$disconnect();
