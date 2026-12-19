import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { apiError } from "@/lib/apiError";
import { sanitizeRichText } from "@/lib/richText";
import { COLOR_IMAGES_PREFIX, colorImagesKey, parseColorImages } from "@/lib/colorImages";
import { guard } from "@/lib/adminSession";

export async function GET(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  try {
    const [products, rows] = await Promise.all([
      prisma.product.findMany({ orderBy: [{ group: "asc" }, { sortOrder: "asc" }] }),
      prisma.siteSetting.findMany({ where: { key: { startsWith: COLOR_IMAGES_PREFIX } } }),
    ]);
    const maps = new Map(rows.map((r) => [r.key, r.value]));
    return NextResponse.json({
      products: products.map((p) => ({ ...p, colorImages: parseColorImages(maps.get(colorImagesKey(p.id))) })),
    });
  } catch (err) {
    return apiError(err, "Could not load products");
  }
}

export async function POST(req: NextRequest) {
  const denied = await guard(req);
  if (denied) return denied;
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { slot, group, cat, name, price, was, off, sizes, colors, sizeChart, description, lpHeadline, lpMeasurementImage, lpDetails, freeDelivery, countdownStrip } = body;

  if (!slot || !cat || !name || !price || !was || !off || !Array.isArray(sizes)) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const groupValue = typeof group === "string" && group.trim().length > 0 ? group.trim() : null;

  try {
    const product = await prisma.product.create({
      data: {
        slot: slot as string,
        group: groupValue,
        cat: cat as string,
        name: name as string,
        price: price as string,
        was: was as string,
        off: off as string,
        description: typeof description === "string" ? sanitizeRichText(description) : "",
        sizes,
        colors: Array.isArray(colors) ? colors.filter((c): c is string => typeof c === "string" && c.trim().length > 0).map((c) => c.trim().slice(0, 80)).slice(0, 40) : [],
        sizeChart: typeof sizeChart === "string" ? sizeChart.slice(0, 5000) : "",
        lpHeadline: typeof lpHeadline === "string" ? lpHeadline : "",
        lpMeasurementImage: typeof lpMeasurementImage === "string" ? lpMeasurementImage : "",
        lpDetails: typeof lpDetails === "string" ? lpDetails : "",
        freeDelivery: !!freeDelivery,
        countdownStrip: !!countdownStrip,
      },
    });

    revalidateTag("products", { expire: 0 });
    return NextResponse.json({ product });
  } catch (err) {
    return apiError(err, "Could not create product");
  }
}
