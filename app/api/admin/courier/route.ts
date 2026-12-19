import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiError } from "@/lib/apiError";
import { FULFILLED, orderAmount, queueConfirmedPurchase } from "@/lib/confirmedPurchase";
import { createConsignment, getBalance, getStatusByConsignment, steadfastConfigured } from "@/lib/steadfast";
import { guard } from "@/lib/adminSession";

export const dynamic = "force-dynamic";

const orderSelect = {
  id: true, ref: true, name: true, phone: true, addr: true, productName: true, size: true, color: true, qty: true,
  total: true, deliveryFee: true, status: true, createdAt: true,
  courierConsignmentId: true, courierTrackingCode: true, courierStatus: true, courierSentAt: true, courierCheckedAt: true,
} as const;

// GET: confirmed orders ready to send, orders still to be confirmed, orders
// already sent, balance.
export async function GET(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  try {
    const configured = steadfastConfigured();
    const [ready, pending, sent] = await Promise.all([
      prisma.order.findMany({
        where: { courierConsignmentId: null, status: "CONFIRMED" },
        orderBy: { createdAt: "desc" },
        take: 200,
        select: orderSelect,
      }),
      prisma.order.findMany({
        where: { courierConsignmentId: null, status: "PENDING" },
        orderBy: { createdAt: "desc" },
        take: 200,
        select: orderSelect,
      }),
      prisma.order.findMany({
        where: { courierConsignmentId: { not: null } },
        orderBy: { courierSentAt: "desc" },
        take: 200,
        select: orderSelect,
      }),
    ]);
    let balance: number | null = null;
    let balanceError: string | null = null;
    if (configured) {
      try {
        balance = await getBalance();
      } catch (e) {
        balanceError = e instanceof Error ? e.message : "Could not load balance";
      }
    }
    const withCod = <T extends { total: string; qty: number; deliveryFee: number }>(rows: T[]) =>
      rows.map((r) => ({ ...r, codAmount: orderAmount(r) }));
    return NextResponse.json({ configured, ready: withCod(ready), pending: withCod(pending), sent: withCod(sent), balance, balanceError });
  } catch (err) {
    return apiError(err, "Could not load courier data");
  }
}

// POST { action: "send" | "refresh" | "unlink", orderIds: string[] }
export async function POST(req: NextRequest) {
  const denied = await guard(req);
  if (denied) return denied;
  let body: { action?: string; orderIds?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  const ids = Array.isArray(body.orderIds) ? body.orderIds.filter((x): x is string => typeof x === "string").slice(0, 100) : [];
  if (ids.length === 0) return NextResponse.json({ error: "Select at least one order" }, { status: 400 });
  if (body.action !== "unlink" && !steadfastConfigured()) {
    return NextResponse.json({ error: "Add STEADFAST_API_KEY and STEADFAST_SECRET_KEY to .env first" }, { status: 400 });
  }

  const results: { id: string; ref: string; ok: boolean; message?: string }[] = [];

  try {
    if (body.action === "send") {
      const orders = await prisma.order.findMany({ where: { id: { in: ids }, courierConsignmentId: null } });
      for (const o of orders) {
        // Only book parcels the customer has agreed to.
        if (o.status !== "CONFIRMED") {
          const message = o.status === "PENDING" ? "Not confirmed yet. Mark it Confirmed on the Orders page first." : `Already marked ${o.status.toLowerCase()}, so it was not sent.`;
          results.push({ id: o.id, ref: o.ref, ok: false, message });
          continue;
        }
        try {
          const c = await createConsignment({
            invoice: o.ref,
            recipient_name: o.name,
            recipient_phone: o.phone,
            recipient_address: o.addr,
            cod_amount: orderAmount(o),
            note: [`${o.productName} (${[o.size, o.color].filter(Boolean).join(", ")}) x${o.qty}`, o.note].filter(Boolean).join(" | ").slice(0, 250),
          });
          const updated = await prisma.order.update({
            where: { id: o.id },
            data: {
              courierConsignmentId: String(c.consignment_id),
              courierTrackingCode: c.tracking_code,
              courierStatus: c.status || "in_review",
              courierSentAt: new Date(),
              courierCheckedAt: new Date(),
              status: "SHIPPED",
            },
          });
          if (!FULFILLED.includes(o.status)) queueConfirmedPurchase(updated, req.nextUrl.origin);
          results.push({ id: o.id, ref: o.ref, ok: true });
        } catch (e) {
          results.push({ id: o.id, ref: o.ref, ok: false, message: e instanceof Error ? e.message : "Failed" });
        }
      }
    } else if (body.action === "refresh") {
      const orders = await prisma.order.findMany({ where: { id: { in: ids }, courierConsignmentId: { not: null } } });
      for (const o of orders) {
        try {
          const st = await getStatusByConsignment(o.courierConsignmentId!);
          await prisma.order.update({
            where: { id: o.id },
            data: {
              courierStatus: st,
              courierCheckedAt: new Date(),
              ...(st === "delivered" ? { status: "DELIVERED" as const } : {}),
              ...(st === "cancelled" ? { status: "CANCELLED" as const } : {}),
            },
          });
          results.push({ id: o.id, ref: o.ref, ok: true });
        } catch (e) {
          results.push({ id: o.id, ref: o.ref, ok: false, message: e instanceof Error ? e.message : "Failed" });
        }
      }
    } else if (body.action === "unlink") {
      // The parcel was deleted in Steadfast, which doesn't tell us. Forget it,
      // so the order can be sent again.
      const orders = await prisma.order.findMany({ where: { id: { in: ids }, courierConsignmentId: { not: null } } });
      for (const o of orders) {
        if (o.status === "DELIVERED") {
          results.push({ id: o.id, ref: o.ref, ok: false, message: "Already delivered, so it stays in Sent." });
          continue;
        }
        const { count } = await prisma.order.updateMany({
          where: { id: o.id, courierConsignmentId: o.courierConsignmentId, status: o.status },
          data: {
            courierConsignmentId: null, courierTrackingCode: null, courierStatus: null, courierSentAt: null, courierCheckedAt: null,
            ...(o.status === "SHIPPED" ? { status: "CONFIRMED" as const } : {}),
          },
        });
        results.push(count ? { id: o.id, ref: o.ref, ok: true } : { id: o.id, ref: o.ref, ok: false, message: "This order just changed. Reload and try again." });
      }
    } else {
      return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    }
    return NextResponse.json({ results });
  } catch (err) {
    return apiError(err, "Courier request failed");
  }
}
