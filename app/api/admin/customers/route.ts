import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { apiError } from "@/lib/apiError";
import { ADMIN_PAGE_SIZE, requestedPage } from "@/lib/adminPagination";
import { orderValueSql, phoneKeySql } from "@/lib/adminOrderQueries";
import { guard } from "@/lib/adminSession";

type Customer = { phone: string; name: string; addr: string; orders: number; spent: number; lastOrder: string };

export async function GET(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  const params = new URL(req.url).searchParams;
  const query = (params.get("q") ?? "").trim().slice(0, 150).toLowerCase();
  const page = requestedPage(params);
  try {
    // Only the requested 50 grouped customers leave PostgreSQL.
    const [result] = await prisma.$queryRaw<{ customers: Customer[]; total: number; filteredTotal: number; page: number }[]>(Prisma.sql`
      WITH history AS (
        SELECT "id", "phone", "name", "addr", "createdAt", "status",
          ${phoneKeySql} AS "phoneKey", ${orderValueSql} AS value FROM "Order"
      ), totals AS (
        SELECT "phoneKey", COUNT(*)::int AS orders,
          SUM(CASE WHEN status = 'CANCELLED' THEN 0 ELSE value END)::float8 AS spent,
          MAX("createdAt") AS "lastOrder"
        FROM history GROUP BY "phoneKey"
      ), latest AS (
        SELECT DISTINCT ON ("phoneKey") "phoneKey", phone, name, addr
        FROM history ORDER BY "phoneKey", "createdAt" DESC, "id" DESC
      ), customers AS (
        SELECT CASE WHEN t."phoneKey" ~ '^8801[3-9][0-9]{8}$' THEN '0' || substring(t."phoneKey" from 4) ELSE l.phone END AS phone,
          l.name, l.addr, t.orders, t.spent,
          to_char(t."lastOrder", 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "lastOrder"
        FROM totals t JOIN latest l USING ("phoneKey")
      ), filtered AS (
        SELECT * FROM customers WHERE ${query} = '' OR strpos(lower(name), ${query}) > 0 OR strpos(phone, ${query}) > 0
      ), meta AS (
        SELECT (SELECT COUNT(*)::int FROM customers) AS total, COUNT(*)::int AS "filteredTotal",
          LEAST(${page}, GREATEST(1, CEIL(COUNT(*)::numeric / ${ADMIN_PAGE_SIZE})))::int AS page FROM filtered
      )
      SELECT meta.*, COALESCE((SELECT jsonb_agg(batch) FROM (
        SELECT * FROM filtered ORDER BY "lastOrder" DESC, phone ASC
        LIMIT ${ADMIN_PAGE_SIZE} OFFSET ((SELECT page FROM meta) - 1) * ${ADMIN_PAGE_SIZE}
      ) batch), '[]'::jsonb) AS customers FROM meta
    `);
    return NextResponse.json({ ...result, pageSize: ADMIN_PAGE_SIZE });
  } catch (err) { return apiError(err, "Could not load customers"); }
}
