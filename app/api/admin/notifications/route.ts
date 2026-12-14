import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiError } from "@/lib/apiError";

export async function GET() {
  try {
    const settings = await prisma.siteSetting.findMany({ where: { key: { in: ["adminSeen:orders", "adminSeen:failed-orders"] } } });
    const since = (section: string) => {
      const date = new Date(settings.find((s) => s.key === `adminSeen:${section}`)?.value ?? 0);
      return Number.isNaN(date.getTime()) ? new Date(0) : date;
    };
    const [orders, failedOrders] = await Promise.all([
      prisma.order.count({ where: { createdAt: { gt: since("orders") } } }),
      prisma.incompleteOrder.count({ where: { status: { in: ["OPEN", "CONTACTED"] }, createdAt: { gt: since("failed-orders") } } }),
    ]);
    return NextResponse.json({ orders, failedOrders });
  } catch (err) { return apiError(err, "Could not load notifications"); }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const date = new Date(body.seenThrough);
    if (!["orders", "failed-orders"].includes(body.section) || !Number.isFinite(date.getTime()) || date.getTime() > Date.now()) {
      return NextResponse.json({ error: "Invalid notification marker" }, { status: 400 });
    }
    const key = `adminSeen:${body.section}`;
    const value = date.toISOString();
    await prisma.$executeRaw`
      INSERT INTO "SiteSetting" ("key", "value", "updatedAt") VALUES (${key}, ${value}, NOW())
      ON CONFLICT ("key") DO UPDATE SET "value" = GREATEST("SiteSetting"."value", EXCLUDED."value"), "updatedAt" = NOW()
    `;
    return NextResponse.json({ ok: true });
  } catch (err) { return apiError(err, "Could not mark notifications read"); }
}
