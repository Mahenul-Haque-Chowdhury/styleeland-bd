import { PrismaClient } from "@prisma/client";
import fs from "node:fs";
const prisma = new PrismaClient();
const rows = JSON.parse(fs.readFileSync("data/categories-seed.json", "utf8"));
for (const r of rows) {
  await prisma.category.upsert({
    where: { name: r.name },
    update: { parent: r.parent, image: r.image, sortOrder: r.sortOrder },
    create: r,
  });
}
console.log("categories:", await prisma.category.count());
await prisma.$disconnect();
