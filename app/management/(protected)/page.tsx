import { prisma } from "@/lib/prisma";
import { StatCard } from "@/components/admin/StatCard";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { EmptyState } from "@/components/admin/TableChrome";
import { BarChart } from "@/components/admin/BarChart";
import { formatTk } from "@/lib/products";
import { orderValueSql, phoneKeySql } from "@/lib/adminOrderQueries";

export const dynamic = "force-dynamic";

const DAYS_TO_SHOW = 14;
// The store operates in Bangladesh; bucket the charts by Dhaka calendar days
// so "today" on the dashboard matches the shop owner's clock, not the
// server's UTC. UTC+6, no DST.
const TZ = "Asia/Dhaka";

// YYYY-MM-DD for the given instant, in Dhaka local time.
function dayKey(d: Date): string {
  // en-CA formats as YYYY-MM-DD.
  return d.toLocaleDateString("en-CA", { timeZone: TZ });
}

// Compact money for chart bar labels: 12500 -> "12.5k", 900 -> "900".
function compactTk(n: number): string {
  if (n >= 1000) {
    const k = n / 1000;
    return `${k % 1 === 0 ? k : k.toFixed(1)}k`;
  }
  return String(Math.round(n));
}

async function getData() {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const chartStart = new Date(Date.now() - 15 * 24 * 60 * 60 * 1000);
  const emptySummary = { totalOrders: 0, revenue: 0, pending: 0, uniqueCustomers: 0, ordersThisWeek: 0, revenueThisWeek: 0 };
  type Daily = { key: string; orders: number; revenue: number };
  try {
    const [summaryRows, recent, daily] = await prisma.$transaction([
      prisma.$queryRaw<(typeof emptySummary)[]>`
        SELECT COUNT(*)::int AS "totalOrders",
          COALESCE(SUM(${orderValueSql}) FILTER (WHERE status <> 'CANCELLED'), 0)::float8 AS revenue,
          COUNT(*) FILTER (WHERE status = 'PENDING')::int AS pending,
          COUNT(DISTINCT ${phoneKeySql})::int AS "uniqueCustomers",
          COUNT(*) FILTER (WHERE "createdAt" >= ${sevenDaysAgo})::int AS "ordersThisWeek",
          COALESCE(SUM(${orderValueSql}) FILTER (WHERE "createdAt" >= ${sevenDaysAgo} AND status <> 'CANCELLED'), 0)::float8 AS "revenueThisWeek"
        FROM "Order"
      `,
      prisma.order.findMany({ orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 6,
        select: { id: true, ref: true, name: true, productName: true, total: true, status: true } }),
      prisma.$queryRaw<Daily[]>`
        SELECT to_char("createdAt" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Dhaka', 'YYYY-MM-DD') AS key,
          COUNT(*)::int AS orders,
          COALESCE(SUM(${orderValueSql}) FILTER (WHERE status <> 'CANCELLED'), 0)::float8 AS revenue
        FROM "Order" WHERE "createdAt" >= ${chartStart} GROUP BY key
      `,
    ]);
    return { summary: summaryRows[0], recent, daily, error: null as string | null };
  } catch (err) {
    console.error(err);
    return { summary: emptySummary, recent: [], daily: [] as Daily[], error: "Could not connect to the database. Check DATABASE_URL and try again." };
  }
}

export default async function AdminDashboard() {
  const { summary, recent, daily, error } = await getData();
  const { revenue, pending, uniqueCustomers, ordersThisWeek, revenueThisWeek } = summary;

  // Build the last DAYS_TO_SHOW Dhaka calendar days, ending on Dhaka "today"
  // (inclusive). Anchor from noon UTC so stepping back whole days never lands
  // on the wrong side of the +6h offset.
  const todayKey = dayKey(new Date());
  const anchor = new Date(`${todayKey}T12:00:00Z`);
  const dailyBuckets = new Map<string, { orders: number; revenue: number }>();
  for (let i = DAYS_TO_SHOW - 1; i >= 0; i--) {
    const d = new Date(anchor.getTime() - i * 24 * 60 * 60 * 1000);
    dailyBuckets.set(dayKey(d), { orders: 0, revenue: 0 });
  }
  for (const day of daily) {
    const bucket = dailyBuckets.get(day.key);
    if (!bucket) continue;
    bucket.orders = day.orders;
    bucket.revenue = day.revenue;
  }
  const chartData = Array.from(dailyBuckets.entries()).map(([key, v]) => ({
    label: new Date(`${key}T12:00:00Z`).toLocaleDateString("en-US", { day: "numeric", month: "short", timeZone: "UTC" }),
    orders: v.orders,
    revenue: v.revenue,
  }));

  return (
    <div className="p-4 sm:p-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="m-0 font-display text-3xl font-extrabold uppercase tracking-[.01em] text-[#18181B]">Dashboard</h1>
          <p className="mt-1 text-sm text-[#71717A]">Overview of orders and customers</p>
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-amber-400/25 bg-amber-50 p-4 text-sm text-amber-700">{error}</div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total orders"
          value={String(summary.totalOrders)}
          delta={ordersThisWeek > 0 ? `+${ordersThisWeek} this week` : undefined}
          icon={
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M4 7h16l-1.4 13H5.4L4 7Z" />
              <path d="M9 7V5.5a3 3 0 0 1 6 0V7" />
            </svg>
          }
        />
        <StatCard
          label="Revenue"
          tone="green"
          value={formatTk(revenue)}
          delta={revenueThisWeek > 0 ? `+${formatTk(revenueThisWeek)} this week` : undefined}
          icon={
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M12 2v20M17 6H9.5a2.5 2.5 0 0 0 0 5h5a2.5 2.5 0 0 1 0 5H7" />
            </svg>
          }
        />
        <StatCard
          label="Pending orders"
          tone="amber"
          value={String(pending)}
          icon={
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 3" />
            </svg>
          }
        />
        <StatCard
          label="Customers"
          tone="violet"
          value={String(uniqueCustomers)}
          icon={
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 20c1.6-3.6 4.2-5.4 8-5.4s6.4 1.8 8 5.4" />
            </svg>
          }
        />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E4E4E7] bg-white p-5">
          <h2 className="m-0 mb-4 text-sm font-bold uppercase tracking-[.14em] text-[#18181B]">Orders - last {DAYS_TO_SHOW} days</h2>
          <BarChart data={chartData.map((d) => ({ label: d.label, value: d.orders }))} />
        </div>
        <div className="rounded-xl border border-[#E4E4E7] bg-white p-5">
          <h2 className="m-0 mb-4 text-sm font-bold uppercase tracking-[.14em] text-[#18181B]">Revenue - last {DAYS_TO_SHOW} days</h2>
          <BarChart
            color="var(--admin-revenue)"
            data={chartData.map((d) => ({ label: d.label, value: d.revenue }))}
            formatValue={formatTk}
            formatLabel={compactTk}
          />
        </div>
      </div>

      <div className="mt-8 rounded-xl border border-[#E4E4E7] bg-white">
        <div className="flex items-center justify-between border-b border-[#E4E4E7] p-5">
          <h2 className="m-0 text-sm font-bold uppercase tracking-[.14em] text-[#18181B]">Recent orders</h2>
          <a href="/management/orders" className="text-xs font-semibold text-accent hover:underline">View all</a>
        </div>
        {recent.length === 0 ? (
          <EmptyState
            title="No orders yet"
            description="Orders placed on the storefront will show up here."
            icon={
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M4 7h16l-1.4 13H5.4L4 7Z" />
                <path d="M9 7V5.5a3 3 0 0 1 6 0V7" />
              </svg>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-[.1em] text-[#71717A]">
                  <th className="px-5 py-3 font-semibold">Ref</th>
                  <th className="px-5 py-3 font-semibold">Customer</th>
                  <th className="px-5 py-3 font-semibold">Product</th>
                  <th className="px-5 py-3 font-semibold">Total</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((o) => (
                  <tr key={o.id} className="border-t border-[#E4E4E7]">
                    <td className="px-5 py-3.5 font-semibold text-accent">{o.ref}</td>
                    <td className="px-5 py-3.5 text-[#3F3F46]">{o.name}</td>
                    <td className="px-5 py-3.5 text-[#52525B]">{o.productName}</td>
                    <td className="px-5 py-3.5 font-semibold text-[#18181B]">{o.total}</td>
                    <td className="px-5 py-3.5"><StatusBadge status={o.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
