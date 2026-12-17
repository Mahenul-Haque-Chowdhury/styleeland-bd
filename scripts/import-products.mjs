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
// Products get standard slots p1..pN in export order; the old ids live on in
// data/legacy-product-slots.json, which next.config.ts uses for redirects.
const SLOTS = JSON.parse(fs.readFileSync("data/legacy-product-slots.json", "utf8"));
const bestsellers = new Set(data.bestsellers?.ids ?? []);
// The old site's copy uses em/en dashes ("Socks — 1 Box"); the new site uses
// commas instead. Line breaks are kept.
const clean = (t) => (t ?? "").replace(/[ \t]*[\u2014\u2013][ \t]*/g, ", ").replace(/,\s*,/g, ",").trim();
// Per-product copy fixes on top of the export (keyed by old id).
const NAME_FIX = {
  "lounge-shorts-multic": "Ladies Lounge Shorts, Mixed Colours",
  "men-lungi-combo": "Premium Lungi, Black + White 2 pcs Combo",
  "men-premium-lungi": "Premium Lungi",
};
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
    active: p.inStock !== false,
    sortOrder: i,
  };
  const slot = SLOTS[p.id];
  if (!slot) throw new Error(`No slot for ${p.id} in data/legacy-product-slots.json`);
  // A row imported before the rename still has the old id as its slot.
  await prisma.product.updateMany({ where: { slot: p.id }, data: { slot } });
  await prisma.product.upsert({
    where: { slot },
    update: fields,
    create: { slot, ...fields, image: null, images: [] },
  });
  n++;
  console.log(`${slot.padEnd(4)} ${group.padEnd(12)} ${cat.padEnd(30)} (was ${p.id})`);
}
console.log(`\nimported ${n} products, total in DB: ${await prisma.product.count()}`);
await prisma.$disconnect();
