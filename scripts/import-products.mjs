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
const bestsellers = new Set(data.bestsellers?.ids ?? []);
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
    name: p.name.trim(),
    price: tk(price),
    was: tk(was),
    off,
    description: (p.desc ?? "").trim(),
    sizes,
    outOfStockSizes,
    active: p.inStock !== false,
    sortOrder: i,
  };
  await prisma.product.upsert({
    where: { slot: p.id },
    update: fields,
    create: { slot: p.id, ...fields, image: null, images: [] },
  });
  n++;
  console.log(`${group.padEnd(12)} ${cat.padEnd(30)} ${p.id}`);
}
console.log(`\nimported ${n} products, total in DB: ${await prisma.product.count()}`);
await prisma.$disconnect();
