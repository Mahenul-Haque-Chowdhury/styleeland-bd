import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { deleteFromR2, keyFromUrl } from "@/lib/r2";
import { mobileVariantUrl } from "@/lib/imageOptimize";
import { apiError } from "@/lib/apiError";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { image, eyebrow, title, copy, ctaLabel, ctaHref, sortOrder } = body;
  const data: Record<string, unknown> = {};
  if (image !== undefined) data.image = image;
  if (eyebrow !== undefined) data.eyebrow = eyebrow;
  if (title !== undefined) data.title = title;
  if (copy !== undefined) data.copy = copy;
  if (ctaLabel !== undefined) data.ctaLabel = ctaLabel;
  if (ctaHref !== undefined) data.ctaHref = ctaHref;
  if (sortOrder !== undefined) data.sortOrder = sortOrder;

  try {
    const slide = await prisma.heroSlide.update({ where: { id }, data });
    revalidateTag("frontend", { expire: 0 });
    return NextResponse.json({ slide });
  } catch (err) {
    return apiError(err, "Could not update hero slide");
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const slide = await prisma.heroSlide.findUnique({ where: { id } });
    if (slide?.image) {
      const key = keyFromUrl(slide.image);
      if (key) {
        try {
          await deleteFromR2(key);
        } catch {
          // best-effort cleanup
        }
      }
      const mobile = mobileVariantUrl(slide.image);
      const mobileKey = mobile ? keyFromUrl(mobile) : null;
      if (mobileKey) await deleteFromR2(mobileKey).catch(() => {});
    }
    await prisma.heroSlide.delete({ where: { id } });
    revalidateTag("frontend", { expire: 0 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiError(err, "Could not delete hero slide");
  }
}
