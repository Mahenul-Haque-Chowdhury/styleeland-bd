import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { deleteFromR2, keyFromUrl } from "@/lib/r2";
import { apiError } from "@/lib/apiError";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { name, sortOrder, image } = body;
  const data: Record<string, unknown> = {};
  if (name !== undefined) {
    if (typeof name !== "string" || !name.trim()) {
      return NextResponse.json({ error: "Category name is required" }, { status: 400 });
    }
    data.name = name.trim();
  }
  if (sortOrder !== undefined) data.sortOrder = sortOrder;
  if (image !== undefined) data.image = image;

  try {
    const before = await prisma.category.findUnique({ where: { id } });
    const category = await prisma.category.update({ where: { id }, data });

    // Product.cat stores the category name as a plain string (not a foreign key),
    // so renaming a category must cascade to every product currently in it.
    if (before && typeof data.name === "string" && data.name !== before.name) {
      await prisma.product.updateMany({ where: { cat: before.name }, data: { cat: data.name } });
    }

    revalidateTag("products", { expire: 0 });
    return NextResponse.json({ category });
  } catch (err) {
    return apiError(err, "Could not update category");
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const force = req.nextUrl.searchParams.get("force") === "true";

  try {
    const category = await prisma.category.findUnique({ where: { id } });
    if (!category) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 });
    }

    const productCount = await prisma.product.count({ where: { cat: category.name } });
    if (productCount > 0 && !force) {
      return NextResponse.json(
        { error: `${productCount} product${productCount === 1 ? "" : "s"} still use this category`, productCount },
        { status: 409 }
      );
    }

    if (category.image) {
      const key = keyFromUrl(category.image);
      if (key) {
        try {
          await deleteFromR2(key);
        } catch {
          // best-effort cleanup
        }
      }
    }

    await prisma.category.delete({ where: { id } });
    revalidateTag("products", { expire: 0 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiError(err, "Could not delete category");
  }
}
