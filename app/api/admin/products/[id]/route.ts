import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { deleteFromR2, keyFromUrl } from "@/lib/r2";
import { variantUrls } from "@/lib/heroImage";
import { apiError } from "@/lib/apiError";
import { sanitizeRichText } from "@/lib/richText";
import { cleanColorImages, colorImagesKey } from "@/lib/colorImages";
import { guard } from "@/lib/adminSession";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await guard(req);
  if (denied) return denied;
  const { id } = await params;

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { group, cat, name, price, was, off, description, sizes, colors, sizeChart, outOfStockSizes, image, images, active, sortOrder, lpHeadline, lpMeasurementImage, lpDetails, freeDelivery, countdownStrip, colorImages } = body;

  const data: Record<string, unknown> = {};
  if (group !== undefined) data.group = typeof group === "string" && group.trim().length > 0 ? group.trim() : null;
  if (cat !== undefined) data.cat = cat;
  if (name !== undefined) data.name = name;
  if (price !== undefined) data.price = price;
  if (was !== undefined) data.was = was;
  if (off !== undefined) data.off = off;
  if (description !== undefined) data.description = typeof description === "string" ? sanitizeRichText(description) : "";
  if (sizes !== undefined) data.sizes = sizes;
  if (colors !== undefined) data.colors = Array.isArray(colors) ? colors.filter((c): c is string => typeof c === "string" && c.trim().length > 0).map((c) => c.trim().slice(0, 80)).slice(0, 40) : [];
  if (sizeChart !== undefined) data.sizeChart = typeof sizeChart === "string" ? sizeChart.slice(0, 5000) : "";
  if (outOfStockSizes !== undefined) data.outOfStockSizes = outOfStockSizes;
  if (image !== undefined) data.image = image;
  if (images !== undefined) data.images = images;
  if (active !== undefined) data.active = active;
  if (sortOrder !== undefined) data.sortOrder = sortOrder;
  if (lpHeadline !== undefined) data.lpHeadline = typeof lpHeadline === "string" ? lpHeadline : "";
  if (lpMeasurementImage !== undefined) data.lpMeasurementImage = typeof lpMeasurementImage === "string" ? lpMeasurementImage : "";
  if (lpDetails !== undefined) data.lpDetails = typeof lpDetails === "string" ? lpDetails : "";
  if (freeDelivery !== undefined) data.freeDelivery = !!freeDelivery;
  if (countdownStrip !== undefined) data.countdownStrip = !!countdownStrip;

  try {
    const product = await prisma.product.update({ where: { id }, data });
    if (colorImages !== undefined) {
      const key = colorImagesKey(id);
      const map = cleanColorImages(colorImages, product.colors, product.images);
      const value = JSON.stringify(map);
      if (Object.keys(map).length === 0) await prisma.siteSetting.deleteMany({ where: { key } });
      else await prisma.siteSetting.upsert({ where: { key }, create: { key, value }, update: { value } });
    }
    revalidateTag("products", { expire: 0 });
    return NextResponse.json({ product });
  } catch (err) {
    return apiError(err, "Could not update product");
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await guard(req);
  if (denied) return denied;
  const { id } = await params;

  try {
    const product = await prisma.product.findUnique({ where: { id } });

    const urls = new Set<string>();
    if (product?.image) urls.add(product.image);
    product?.images.forEach((u) => urls.add(u));
    // Size variants (e.g. the card thumbnail) stored next to each upload.
    for (const u of [...urls]) variantUrls(u).forEach((v) => urls.add(v));

    for (const url of urls) {
      const key = keyFromUrl(url);
      if (key) {
        try {
          await deleteFromR2(key);
        } catch {
          // best-effort cleanup, don't block product deletion
        }
      }
    }

    await prisma.product.delete({ where: { id } });
    await prisma.siteSetting.deleteMany({ where: { key: colorImagesKey(id) } });
    revalidateTag("products", { expire: 0 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiError(err, "Could not delete product");
  }
}
