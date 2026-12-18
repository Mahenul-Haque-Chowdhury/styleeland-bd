import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiError } from "@/lib/apiError";
import { Prisma } from "@prisma/client";
import { ADMIN_PAGE_SIZE, clampPage, requestedPage } from "@/lib/adminPagination";
import { orderFilters, phoneKeySql } from "@/lib/adminOrderQueries";
import { guard } from "@/lib/adminSession";

export async function GET(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  const seenThrough = new Date().toISOString();
  const params = new URL(req.url).searchParams;
  let where: Prisma.OrderWhereInput;
  try { where = orderFilters(params); }
  catch { return NextResponse.json({ error: "Invalid order status" }, { status: 400 }); }
  try {
    const result = await prisma.$transaction(async (tx) => {
      const groups = await tx.order.groupBy({ by: ["status"], _count: { _all: true } });
      const total = groups.reduce((sum, group) => sum + group._count._all, 0);
      const filteredTotal = Object.keys(where).length ? await tx.order.count({ where }) : total;
      const page = clampPage(requestedPage(params), filteredTotal);
      const entries = await tx.order.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: ADMIN_PAGE_SIZE, skip: (page - 1) * ADMIN_PAGE_SIZE });
      const ids = entries.map((o) => o.id);
      const [returning] = await tx.$queryRaw<{ total: number; ids: string[] }[]>(Prisma.sql`
        WITH history AS (
          SELECT "id", "createdAt", ${phoneKeySql} AS phone FROM "Order"
        ), visits AS (
          SELECT "id", phone, row_number() OVER (PARTITION BY phone ORDER BY "createdAt", "id") AS visit
          FROM history WHERE phone ~ '^8801[3-9][0-9]{8}$'
        )
        SELECT COUNT(DISTINCT phone) FILTER (WHERE visit > 1)::int AS total,
          COALESCE(array_agg("id") FILTER (WHERE visit > 1 AND ${ids.length ? Prisma.sql`"id" IN (${Prisma.join(ids)})` : Prisma.sql`FALSE`}), ARRAY[]::text[]) AS ids
        FROM visits
      `);
      const returningIds = new Set(returning.ids);
      return {
        orders: entries.map((o) => ({ ...o, isReturningCustomer: returningIds.has(o.id) })),
        total, filteredTotal, page, pageSize: ADMIN_PAGE_SIZE,
        totalReturningCustomers: returning.total,
        statusCounts: Object.fromEntries(groups.map((g) => [g.status, g._count._all])),
      };
    }, { isolationLevel: "RepeatableRead" });
    return NextResponse.json({ ...result, seenThrough });
  } catch (err) {
    return apiError(err, "Could not load orders");
  }
}
