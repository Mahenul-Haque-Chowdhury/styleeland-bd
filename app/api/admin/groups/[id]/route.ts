import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { apiError } from "@/lib/apiError";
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

  const { name, sortOrder } = body;
  const data: Record<string, unknown> = {};
  if (name !== undefined) {
    if (typeof name !== "string" || !name.trim()) {
      return NextResponse.json({ error: "Group name is required" }, { status: 400 });
    }
    data.name = name.trim();
  }
  if (sortOrder !== undefined) data.sortOrder = sortOrder;

  try {
    const before = await prisma.group.findUnique({ where: { id } });
    const group = await prisma.group.update({ where: { id }, data });

    // Product.group stores the group name as a plain string (not a foreign key),
    // so renaming a group (e.g. "Winter Combo" -> "Summer Sale") must cascade to
    // every product currently tagged with it.
    if (before && typeof data.name === "string" && data.name !== before.name) {
      await prisma.product.updateMany({ where: { group: before.name }, data: { group: data.name } });
    }

    revalidateTag("products", { expire: 0 });
    return NextResponse.json({ group });
  } catch (err) {
    return apiError(err, "Could not update group");
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await guard(req);
  if (denied) return denied;
  const { id } = await params;
  const force = req.nextUrl.searchParams.get("force") === "true";

  try {
    const group = await prisma.group.findUnique({ where: { id } });
    if (!group) {
      return NextResponse.json({ error: "Group not found" }, { status: 404 });
    }

    const productCount = await prisma.product.count({ where: { group: group.name } });
    if (productCount > 0 && !force) {
      return NextResponse.json(
        { error: `${productCount} product${productCount === 1 ? "" : "s"} still use this group`, productCount },
        { status: 409 }
      );
    }

    await prisma.group.delete({ where: { id } });
    revalidateTag("products", { expire: 0 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiError(err, "Could not delete group");
  }
}
