import { NextRequest, NextResponse, after } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiError } from "@/lib/apiError";
import { OrderStatus, Prisma } from "@prisma/client";
import { sendCapiEvent, capiConfigured } from "@/lib/metaCapi";
import { confirmedPurchaseEventId, splitName, guessCity } from "@/lib/metaEvents";
import { priceToNumber } from "@/lib/products";

const VALID_STATUSES = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"] as const;

// Statuses that mean "this order is real" (not cancelled, not unverified).
const FULFILLED: OrderStatus[] = ["CONFIRMED", "SHIPPED", "DELIVERED"];

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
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

    // COD orders are often cancelled after checkout, but the checkout-time
    // Purchase can't be retracted. When an order first becomes real, send a
    // ConfirmedPurchase so ad sets can optimise on buyers who don't cancel.
    // The ref-derived event_id stops Meta double-counting a re-confirmation.
    if (
      capiConfigured() &&
      before &&
      !FULFILLED.includes(before.status) &&
      FULFILLED.includes(order.status)
    ) {
      const { fn, ln } = splitName(order.name);
      const value = priceToNumber(order.total) * order.qty + (order.deliveryFee || 0);
      const eventSourceUrl = `${req.nextUrl.origin}/order/${encodeURIComponent(order.ref)}`;
      after(() =>
        sendCapiEvent({
          eventName: "ConfirmedPurchase",
          eventId: confirmedPurchaseEventId(order.ref),
          eventSourceUrl,
          // No request IP/UA here: this request is the admin's, not the buyer's.
          user: {
            phone: order.phone,
            firstName: fn,
            lastName: ln,
            city: guessCity(order.addr),
            externalId: order.phone,
          },
          customData: {
            value: Math.round(value),
            currency: "BDT",
            content_type: "product",
            content_ids: [order.productSlot],
            content_name: order.productName,
            num_items: order.qty,
            order_id: order.ref,
          },
        })
      );
    }

    return NextResponse.json({ order });
  } catch (err) {
    return apiError(err, "Could not update order");
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    await prisma.order.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiError(err, "Could not delete order");
  }
}
