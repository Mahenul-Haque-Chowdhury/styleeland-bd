import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { allowed, requirementFor } from "@/lib/adminAccess";
import { getViewer } from "@/lib/adminSession";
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
  const viewer = await getViewer();
  if (!viewer || !allowed(viewer, requirementFor("/management"))) redirect("/management/login");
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
    <div className="p-4 sm:p-8 sm:pt-6">
      <div className="relative mb-6 overflow-hidden rounded-[24px] bg-[#0c2747] p-6 text-white sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-[#1d63c9]/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 right-40 h-60 w-60 rounded-full bg-[#7fb0f5]/20 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[.2em] text-[#8fa3c2]">Dashboard</div>
            <h1 className="m-0 mt-2 font-display text-[34px] leading-tight text-white sm:text-[40px]">Welcome back<span className="bn-title !text-[#8fa3c2]">স্বাগতম</span></h1>
            <p className="m-0 mt-1.5 text-[14px] text-[#b4c1d6]">Here&apos;s how Stylee Land is doing this week · এই সপ্তাহের হিসাব</p>
          </div>
          <div className="flex gap-3">
            <div className="rounded-2xl bg-white/8 px-5 py-3.5 ring-1 ring-white/10">
              <div className="text-[11px] text-[#8fa3c2]">Orders, 7 days · <span className="bn">৭ দিনের অর্ডার</span></div>
              <div className="mt-1 text-[22px] font-bold tabular-nums">{ordersThisWeek}</div>
            </div>
            <div className="rounded-2xl bg-white/8 px-5 py-3.5 ring-1 ring-white/10">
              <div className="text-[11px] text-[#8fa3c2]">Revenue, 7 days · <span className="bn">৭ দিনের বিক্রি</span></div>
              <div className="mt-1 text-[22px] font-bold tabular-nums">{formatTk(revenueThisWeek)}</div>
            </div>
            <a href="/management/orders" className="hidden items-center gap-2 self-center rounded-full bg-white px-5 py-3 text-[13px] font-semibold text-[#0c2747] no-underline transition-colors hover:bg-[#dbe7fa] sm:flex">
              View orders · অর্ডার দেখুন →
            </a>
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-2xl border border-amber-400/25 bg-amber-50 p-4 text-sm text-amber-700">{error}</div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total orders · মোট অর্ডার"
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
          label="Revenue · মোট বিক্রি"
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
          label="Pending orders · পেন্ডিং অর্ডার"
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
          label="Customers · কাস্টমার"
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
        <div className="rounded-2xl border border-[#e3e8ef] bg-white p-5">
          <h2 className="m-0 mb-4 font-display text-[19px] text-[#0c2747]">Orders, last {DAYS_TO_SHOW} days<span className="bn-sub">গত ১৪ দিনের অর্ডার</span></h2>
          <BarChart data={chartData.map((d) => ({ label: d.label, value: d.orders }))} />
        </div>
        <div className="rounded-2xl border border-[#e3e8ef] bg-white p-5">
          <h2 className="m-0 mb-4 font-display text-[19px] text-[#0c2747]">Revenue, last {DAYS_TO_SHOW} days<span className="bn-sub">গত ১৪ দিনের বিক্রি</span></h2>
          <BarChart
            color="var(--admin-revenue)"
            data={chartData.map((d) => ({ label: d.label, value: d.revenue }))}
            formatValue={formatTk}
            formatLabel={compactTk}
          />
        </div>
      </div>

      <div className="mt-8 rounded-2xl border border-[#e3e8ef] bg-white">
        <div className="flex items-center justify-between border-b border-[#e3e8ef] p-5">
          <h2 className="m-0 font-display text-[19px] text-[#0c2747]">Recent orders<span className="bn-sub">সাম্প্রতিক অর্ডার</span></h2>
          <a href="/management/orders" className="text-xs font-semibold text-accent hover:underline">View all · সব দেখুন</a>
        </div>
        {recent.length === 0 ? (
          <EmptyState
            title="No orders yet · এখনো কোনো অর্ডার নেই"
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
                <tr className="text-left text-[11px] uppercase tracking-[.1em] text-[#6b7689]">
                  <th className="px-5 py-3 font-semibold">Ref</th>
                  <th className="px-5 py-3 font-semibold">Customer</th>
                  <th className="px-5 py-3 font-semibold">Product</th>
                  <th className="px-5 py-3 font-semibold">Total</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((o) => (
                  <tr key={o.id} className="border-t border-[#e3e8ef]">
                    <td className="px-5 py-3.5 font-semibold text-accent">{o.ref}</td>
                    <td className="px-5 py-3.5 text-[#33405a]">{o.name}</td>
                    <td className="px-5 py-3.5 text-[#4e5768]">{o.productName}</td>
                    <td className="px-5 py-3.5 font-semibold text-[#0c2747]">{o.total}</td>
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
