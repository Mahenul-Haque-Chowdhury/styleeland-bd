import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sortLeadFirst } from "@/lib/products";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";

  if (q.length < 2) {
    return NextResponse.json({ products: [] });
  }

  try {
    const products = await prisma.product.findMany({
      where: {
        active: true,
        OR: [{ name: { contains: q, mode: "insensitive" } }, { cat: { contains: q, mode: "insensitive" } }],
      },
      orderBy: [{ group: "asc" }, { sortOrder: "asc" }],
      take: 40,
    });
    // Same query from different visitors is answered by the CDN, not the DB.
    return NextResponse.json(
      { products: await sortLeadFirst(products) },
      { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600" } }
    );
  } catch {
    return NextResponse.json({ error: "Search failed" }, { status: 500 });
  }
}
