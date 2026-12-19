import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { orderValueSql, phoneKeySql } from "@/lib/adminOrderQueries";
import { districtAliases, districtNames } from "./districts";
import type { CountRow, PeriodTotals, ProductRow, StoreRange, StoreReport, TrendPoint } from "./storeTypes";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
// Bangladesh is UTC+6 all year. "Dhaka clock" dates below hold Dhaka wall time in their UTC fields.
const OFFSET = 6 * HOUR;

const localSql = Prisma.sql`("createdAt" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Dhaka')`;
const KEPT = Prisma.sql`status <> 'CANCELLED'`;
// The columns hold UTC without a zone, so compare against the same thing.
const ts = (ms: number) => Prisma.sql`${new Date(ms).toISOString().slice(0, 23)}::timestamp`;
// One checkout with several products is saved as several orders that share this part of the id.
const checkoutKeySql = Prisma.sql`regexp_replace(id, '^(checkout:.+):[0-9]+$', '\\1')`;

function windowFor(range: StoreRange, now: number, first: number) {
  const clock = new Date(now + OFFSET);
  const midnight = Date.UTC(clock.getUTCFullYear(), clock.getUTCMonth(), clock.getUTCDate()) - OFFSET;
  if (range === "all") {
    const start = Math.min(first, now);
    return { start, previousStart: null, shift: 0, bucket: now - start > 92 * DAY ? ("month" as const) : ("day" as const) };
  }
  if (range === "12m") {
    const start = Date.UTC(clock.getUTCFullYear(), clock.getUTCMonth() - 11, 1) - OFFSET;
    const previousStart = Date.UTC(clock.getUTCFullYear() - 1, clock.getUTCMonth() - 11, 1) - OFFSET;
    return { start, previousStart, shift: start - previousStart, bucket: "month" as const };
  }
  const days = { today: 1, "7d": 7, "30d": 30, "90d": 90 }[range];
  const start = midnight - (days - 1) * DAY;
  return { start, previousStart: start - days * DAY, shift: days * DAY, bucket: range === "today" ? ("hour" as const) : ("day" as const) };
}

function bucketKeys(bucket: StoreReport["bucket"], start: number, now: number): string[] {
  const length = { hour: 13, day: 10, month: 7 }[bucket];
  const end = new Date(now + OFFSET).toISOString().slice(0, length);
  const keys: string[] = [];
  const cursor = new Date(start + OFFSET);
  if (bucket === "month") cursor.setUTCDate(1);
  for (let key = cursor.toISOString().slice(0, length); key <= end; key = cursor.toISOString().slice(0, length)) {
    keys.push(key);
    if (bucket === "month") cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    else cursor.setTime(cursor.getTime() + (bucket === "day" ? DAY : HOUR));
  }
  return keys;
}

const totalsQuery = (from: number, to: number) => prisma.$queryRaw<PeriodTotals[]>`
  WITH everyone AS (
    SELECT ${phoneKeySql} AS who, MIN("createdAt") AS first, COUNT(DISTINCT ${checkoutKeySql}) AS checkouts
    FROM "Order" WHERE "createdAt" <= ${ts(to)} GROUP BY 1
  ), buyers AS (
    SELECT DISTINCT ${phoneKeySql} AS who FROM "Order" WHERE "createdAt" >= ${ts(from)} AND "createdAt" <= ${ts(to)}
  ), people AS (
    SELECT COUNT(*)::int AS customers,
      COUNT(*) FILTER (WHERE first >= ${ts(from)})::int AS "newCustomers",
      COUNT(*) FILTER (WHERE checkouts > 1)::int AS "repeatCustomers"
    FROM buyers JOIN everyone USING (who)
  ), sales AS (
    SELECT COUNT(*)::int AS orders,
      COALESCE(SUM(${orderValueSql}) FILTER (WHERE ${KEPT}), 0)::float8 AS revenue,
      COALESCE(SUM(qty) FILTER (WHERE ${KEPT}), 0)::int AS units,
      COUNT(*) FILTER (WHERE status = 'PENDING')::int AS pending,
      COUNT(*) FILTER (WHERE status = 'CANCELLED')::int AS cancelled,
      COALESCE(SUM(${orderValueSql}) FILTER (WHERE status = 'CANCELLED'), 0)::float8 AS "cancelledValue",
      COALESCE(SUM("deliveryFee") FILTER (WHERE ${KEPT}), 0)::int AS "deliveryFees"
    FROM "Order" WHERE "createdAt" >= ${ts(from)} AND "createdAt" <= ${ts(to)}
  ) SELECT * FROM sales, people`;

export async function getStoreReport(range: StoreRange, now = Date.now()): Promise<StoreReport> {
  const [head] = await prisma.$queryRaw<(StoreReport["allTime"] & { firstKey: string | null })[]>`
    SELECT COUNT(*)::int AS orders,
      COALESCE(SUM(${orderValueSql}) FILTER (WHERE ${KEPT}), 0)::float8 AS revenue,
      COUNT(*) FILTER (WHERE status = 'PENDING')::int AS pending,
      COUNT(*) FILTER (WHERE status = 'CONFIRMED')::int AS confirmed,
      COUNT(*) FILTER (WHERE status = 'CANCELLED')::int AS cancelled,
      COUNT(DISTINCT ${phoneKeySql})::int AS customers,
      COUNT(*) FILTER (WHERE status = 'PENDING' AND "createdAt" < ${ts(now - DAY)})::int AS "latePending",
      (SELECT COUNT(*)::int FROM "IncompleteOrder" WHERE status = 'OPEN') AS "openCheckouts",
      to_char(MIN("createdAt"), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "firstKey"
    FROM "Order"`;
  const { firstKey, ...allTime } = head;
  const first = firstKey ? Date.parse(firstKey) : now;
  const { start, previousStart, shift, bucket } = windowFor(range, now, first);
  const inRange = Prisma.sql`"createdAt" >= ${ts(start)} AND "createdAt" <= ${ts(now)}`;
  const keyFormat = { hour: 'YYYY-MM-DD"T"HH24', day: "YYYY-MM-DD", month: "YYYY-MM" }[bucket];
  // Growth against a period the shop was not open for would be misleading.
  const comparable = previousStart !== null && first <= previousStart;

  // One transaction, so the whole report uses a single database connection.
  const [current, previous, trend, statuses, products, unsold, categories, sizes, districts, times, checkouts] = await prisma.$transaction([
    totalsQuery(start, now),
    totalsQuery(previousStart ?? start, now - shift),
    prisma.$queryRaw<TrendPoint[]>`
      SELECT to_char(${localSql}, ${keyFormat}) AS key, COUNT(*)::int AS orders,
        COUNT(*) FILTER (WHERE status = 'CANCELLED')::int AS cancelled,
        COALESCE(SUM(${orderValueSql}) FILTER (WHERE ${KEPT}), 0)::float8 AS revenue
      FROM "Order" WHERE ${inRange} GROUP BY 1`,
    prisma.$queryRaw<CountRow[]>`SELECT status::text AS name, COUNT(*)::int AS count FROM "Order" WHERE ${inRange} GROUP BY 1`,
    prisma.$queryRaw<ProductRow[]>`
      SELECT (array_agg("productName" ORDER BY "createdAt" DESC))[1] AS name, COUNT(*)::int AS orders,
        COALESCE(SUM(qty) FILTER (WHERE ${KEPT}), 0)::int AS units,
        COALESCE(SUM(${orderValueSql}) FILTER (WHERE ${KEPT}), 0)::float8 AS revenue,
        COUNT(*) FILTER (WHERE status = 'CANCELLED')::int AS cancelled
      FROM "Order" WHERE ${inRange} GROUP BY "productSlot" ORDER BY revenue DESC, orders DESC, name LIMIT 10`,
    prisma.$queryRaw<{ name: string; total: number }[]>`
      SELECT p.name, (COUNT(*) OVER ())::int AS total FROM "Product" p
      WHERE p.active AND NOT EXISTS (SELECT 1 FROM "Order" WHERE "productSlot" = p.slot AND ${KEPT} AND "Order"."createdAt" >= ${ts(start)} AND "Order"."createdAt" <= ${ts(now)})
      ORDER BY p.name LIMIT 8`,
    prisma.$queryRaw<{ name: string; revenue: number }[]>`
      SELECT COALESCE(p.cat, 'Removed products') AS name, SUM(o.value)::float8 AS revenue
      FROM (SELECT "productSlot", ${orderValueSql} AS value FROM "Order" WHERE ${inRange} AND ${KEPT}) o
      LEFT JOIN "Product" p ON p.slot = o."productSlot" GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 8`,
    prisma.$queryRaw<CountRow[]>`
      SELECT size AS name, SUM(qty)::int AS count FROM "Order" WHERE ${inRange} AND ${KEPT} GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 8`,
    prisma.$queryRaw<{ name: string | null; count: number }[]>`
      SELECT d.name, COUNT(*)::int AS count
      FROM (SELECT normalize(lower(addr), NFC) AS addr FROM "Order" WHERE ${inRange}) o
      LEFT JOIN LATERAL (
        -- People write the district last, so the match furthest along wins.
        SELECT a.name FROM unnest(${districtNames}::text[], ${districtAliases}::text[]) AS a(name, alias)
        WHERE strpos(o.addr, a.alias) > 0 ORDER BY strpos(o.addr, a.alias) DESC, length(a.alias) DESC LIMIT 1
      ) d ON TRUE GROUP BY 1 ORDER BY 2 DESC, 1`,
    prisma.$queryRaw<{ dow: number; hour: number; count: number }[]>`
      SELECT EXTRACT(DOW FROM ${localSql})::int AS dow, EXTRACT(HOUR FROM ${localSql})::int AS hour, COUNT(*)::int AS count
      FROM "Order" WHERE ${inRange} GROUP BY 1, 2`,
    prisma.$queryRaw<CountRow[]>`SELECT status AS name, COUNT(*)::int AS count FROM "IncompleteOrder" WHERE ${inRange} GROUP BY 1`,
  ]);

  const byKey = new Map(trend.map((t) => [t.key, t]));
  const hours = Array<number>(24).fill(0);
  const weekdays = Array<number>(7).fill(0);
  for (const t of times) {
    hours[t.hour] += t.count;
    weekdays[(t.dow + 1) % 7] += t.count; // Postgres counts from Sunday, the week here starts on Saturday.
  }
  const checkout = (status: string) => checkouts.find((c) => c.name === status)?.count ?? 0;

  return {
    range,
    bucket,
    generatedAt: new Date(now).toISOString(),
    allTime,
    current: current[0],
    previous: comparable ? previous[0] : null,
    trend: bucketKeys(bucket, start, now).map((key) => byKey.get(key) ?? { key, orders: 0, revenue: 0, cancelled: 0 }),
    statuses: ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"].map((name) => ({ name, count: statuses.find((s) => s.name === name)?.count ?? 0 })),
    products,
    unsold: { total: unsold[0]?.total ?? 0, names: unsold.map((p) => p.name) },
    categories,
    sizes,
    districts: districts.filter((d): d is CountRow => d.name !== null).slice(0, 8),
    unknownDistrict: districts.find((d) => d.name === null)?.count ?? 0,
    hours,
    weekdays,
    checkouts: {
      started: checkouts.reduce((sum, c) => sum + c.count, 0),
      completed: checkout("CONVERTED"), open: checkout("OPEN"), contacted: checkout("CONTACTED"), dismissed: checkout("DISMISSED"),
    },
  };
}
