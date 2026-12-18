import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiError } from "@/lib/apiError";
import { rateLimit, clientIp } from "@/lib/rateLimit";
import { priceToNumber } from "@/lib/products";

export async function GET(req: NextRequest) {
  if (!(await rateLimit(`order-lookup:${clientIp(req)}`, 20, 60_000))) {
    return NextResponse.json({ error: "Too many requests. Please wait a moment and try again." }, { status: 429 });
  }

  const ref = req.nextUrl.searchParams.get("ref")?.trim() ?? "";
  const phone = req.nextUrl.searchParams.get("phone")?.replace(/\D/g, "") ?? "";

  if (!ref) {
    return NextResponse.json({ error: "Missing order reference" }, { status: 400 });
  }
  if (phone.length < 11) {
    return NextResponse.json({ error: "Enter the phone number used for this order" }, { status: 400 });
  }

  try {
    // Requiring both ref and the matching phone prevents someone from
    // viewing a stranger's order by guessing/incrementing the ref alone,
    // since refs are a predictable sequential format, not random tokens.
    const order = await prisma.order.findFirst({ where: { ref, phone } });
    if (!order) {
      return NextResponse.json({ error: "No order found for that reference and phone number" }, { status: 404 });
    }
    const checkoutPrefix = order.id.match(/^checkout:([0-9a-f-]{36}):\d+$/i)?.[1];
    const checkoutOrders = checkoutPrefix
      ? await prisma.order.findMany({ where: { phone, id: { startsWith: `checkout:${checkoutPrefix}:` } } })
      : [order];
    const primary = checkoutOrders.find((o) => o.id === `checkout:${checkoutPrefix}:0`) ?? order;
    // Internal notes and courier data stay server-side.
    const publicOrder = {
      ref: order.ref, productName: order.productName, productSlot: order.productSlot,
      size: order.size, color: order.color, qty: order.qty, total: order.total,
      deliveryFee: order.deliveryFee, name: order.name, addr: order.addr,
      status: order.status, createdAt: order.createdAt,
    };
    return NextResponse.json({ order: publicOrder, checkout: {
      ref: primary.ref,
      value: checkoutOrders.reduce((sum, o) => sum + priceToNumber(o.total) * o.qty + o.deliveryFee, 0),
      num_items: checkoutOrders.reduce((sum, o) => sum + o.qty, 0),
      content_ids: checkoutOrders.map((o) => o.productSlot),
    } });
  } catch (err) {
    return apiError(err, "Could not look up your order. Please try again.");
  }
}
