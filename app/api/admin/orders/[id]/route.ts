import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiError } from "@/lib/apiError";
import { OrderStatus, Prisma } from "@prisma/client";
import { FULFILLED, queueConfirmedPurchase } from "@/lib/confirmedPurchase";
import { guard } from "@/lib/adminSession";

const VALID_STATUSES = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"] as const;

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

  const { status, internalNote } = body;

  const data: Prisma.OrderUpdateInput = {};

  if (status !== undefined) {
    if (typeof status !== "string" || !VALID_STATUSES.includes(status as (typeof VALID_STATUSES)[number])) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }
    data.status = status as OrderStatus;
  }

  if (internalNote !== undefined) {
    if (typeof internalNote !== "string" && internalNote !== null) {
      return NextResponse.json({ error: "Invalid note" }, { status: 400 });
    }
    data.internalNote = typeof internalNote === "string" ? internalNote.slice(0, 2000) : null;
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  try {
    const before = data.status
      ? await prisma.order.findUnique({ where: { id }, select: { status: true } })
      : null;
    const order = await prisma.order.update({ where: { id }, data });

    if (before && !FULFILLED.includes(before.status) && FULFILLED.includes(order.status)) {
      queueConfirmedPurchase(order, req.nextUrl.origin);
    }

    return NextResponse.json({ order });
  } catch (err) {
    return apiError(err, "Could not update order");
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await guard(req);
  if (denied) return denied;
  const { id } = await params;
  try {
    await prisma.order.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiError(err, "Could not delete order");
  }
}
