"use client";

import { useEffect, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { STORE_RANGES, type StoreRange, type StoreReport as Report, type TrendPoint } from "@/lib/analytics/storeTypes";
import { ExternalSources } from "./AnalyticsDashboard";

const BANGLA: boolean = true;
const ORDERS = "#1d63c9";
const REVENUE = "#0f9d78";
const GRID = "#e3e8ef";
const AXIS = "#6b7689";

const RANGE_LABELS: Record<StoreRange, { en: string; bn: string; before: string }> = {
  today: { en: "Today", bn: "আজ", before: "yesterday by this time" },
  "7d": { en: "7 days", bn: "৭ দিন", before: "the 7 days before" },
  "30d": { en: "30 days", bn: "৩০ দিন", before: "the 30 days before" },
  "90d": { en: "90 days", bn: "৯০ দিন", before: "the 90 days before" },
  "12m": { en: "12 months", bn: "১২ মাস", before: "the year before" },
  all: { en: "All time", bn: "শুরু থেকে", before: "" },
};
const EXTERNAL_DAYS: Record<StoreRange, number> = { today: 7, "7d": 7, "30d": 30, "90d": 90, "12m": 90, all: 90 };
const STATUS_LABELS: Record<string, string> = { PENDING: "Pending", CONFIRMED: "Confirmed", SHIPPED: "Shipped", DELIVERED: "Delivered", CANCELLED: "Cancelled" };
const WEEKDAYS = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];

const nf = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const cf = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const num = (n: number) => nf.format(n);
const tk = (n: number) => `Tk ${nf.format(n)}`;
const share = (part: number, whole: number) => (whole > 0 ? (part / whole) * 100 : 0);
const pct = (n: number) => `${n.toFixed(1)}%`;
const hourLabel = (h: number) => `${h % 12 || 12} ${h < 12 ? "am" : "pm"}`;

function bucketLabel(key: string, bucket: Report["bucket"]) {
  if (bucket === "hour") return hourLabel(Number(key.slice(11, 13)));
  const date = new Date(`${key.length === 7 ? `${key}-01` : key}T12:00:00Z`);
  return date.toLocaleDateString("en-GB", bucket === "month" ? { month: "short", year: "numeric", timeZone: "UTC" } : { day: "numeric", month: "short", timeZone: "UTC" });
}

function Bn({ children }: { children: string }) {
  return BANGLA ? <span className="bn-sub">{children}</span> : null;
}

function Panel({ title, bn, note, children }: { title: string; bn: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="min-w-0 rounded-2xl border border-[#e3e8ef] bg-white p-5">
      <h2 className="m-0 text-[16px] font-semibold text-[#0c2747]">
        {title}
        <Bn>{bn}</Bn>
      </h2>
      {note && <p className="m-0 mt-1 text-[12px] text-[#6b7689]">{note}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Empty({ children = "No orders in this period." }: { children?: string }) {
  return <p className="m-0 py-6 text-center text-[13px] text-[#6b7689]">{children}</p>;
}

/** `good` says which direction is good news. */
function Change({ now, before, good, points = false, versus }: { now: number; before?: number; good: "up" | "down"; points?: boolean; versus: string }) {
  if (before === undefined || (!points && before === 0)) return null;
  const diff = points ? now - before : ((now - before) / before) * 100;
  const flat = Math.abs(diff) < 0.05;
  const tone = flat ? "text-[#6b7689]" : diff > 0 === (good === "up") ? "text-[#0f7d61]" : "text-[#b4232f]";
  return (
    <span className={`text-[12px] font-semibold ${tone}`}>
      {flat ? "No change" : `${diff > 0 ? "▲" : "▼"} ${Math.abs(diff) >= 1000 ? num(Math.abs(diff)) : Math.abs(diff).toFixed(1)}${points ? " points" : "%"}`}
      <span className="sr-only"> compared with {versus}</span>
    </span>
  );
}

function Tile({ label, bn, value, note, change }: { label: string; bn: string; value: string; note?: string; change?: React.ReactNode }) {
  return (
    <div className="min-w-0 rounded-2xl border border-[#e3e8ef] bg-white p-4 sm:p-5">
      <div className="text-[13px] text-[#6b7689]">
        {label}
        <Bn>{bn}</Bn>
      </div>
      <div className="mt-2 wrap-break-word text-[22px] font-semibold leading-tight text-[#0c2747] sm:text-[26px]">{value}</div>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
        {change}
        {note && <span className="text-[12px] text-[#6b7689]">{note}</span>}
      </div>
    </div>
  );
}

function RankBars({ rows, format = num, color = ORDERS, whole }: { rows: { name: string; value: number }[]; format?: (n: number) => string; color?: string; whole: number }) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  if (!rows.some((r) => r.value > 0)) return <Empty />;
  return (
    <ul className="m-0 flex list-none flex-col gap-3 p-0">
      {rows.map((r) => (
        <li key={r.name} title={`${r.name}: ${format(r.value)} (${pct(share(r.value, whole))})`}>
          <div className="flex items-baseline justify-between gap-3 text-[13px]">
            <span className="min-w-0 truncate text-[#4e5768]">{r.name}</span>
            <span className="shrink-0 font-semibold tabular-nums text-[#0c2747]">{format(r.value)}</span>
          </div>
          <div className="mt-1.5 h-2 rounded-r-[4px] bg-[#f1f4f8]">
            <div className="h-2 rounded-r-[4px]" style={{ width: `${(r.value / max) * 100}%`, background: color }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

type ChartRow = { label: string; orders: number } & Partial<TrendPoint>;
type TipProps = { active?: boolean; payload?: readonly { payload?: ChartRow }[] };

function Tip({ active, payload }: TipProps) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  return (
    <div className="rounded-lg border border-[#e3e8ef] bg-white px-3 py-2 text-[12px] text-[#4e5768] shadow-md">
      <div className="font-semibold text-[#0c2747]">{row.label}</div>
      <div>{num(row.orders)} orders{row.cancelled ? `, ${num(row.cancelled)} cancelled` : ""}</div>
      {row.revenue !== undefined && <div>{tk(row.revenue)}</div>}
    </div>
  );
}

const tick = { fill: AXIS, fontSize: 11 };
const margin = { top: 8, right: 8, bottom: 0, left: 0 };

function OrderColumns({ data, height = 230, name }: { data: ChartRow[]; height?: number; name: string }) {
  return (
    <div role="img" aria-label={name}>
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} margin={margin}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="label" tick={tick} axisLine={{ stroke: GRID }} tickLine={false} minTickGap={18} />
          <YAxis tick={tick} axisLine={false} tickLine={false} width={40} allowDecimals={false} />
          <Tooltip content={<Tip />} cursor={{ fill: "#f1f4f8" }} />
          <Bar dataKey="orders" fill={ORDERS} maxBarSize={24} radius={[4, 4, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function RevenueArea({ data }: { data: ChartRow[] }) {
  return (
    <div role="img" aria-label="Revenue over time">
      <ResponsiveContainer width="100%" height={230}>
        <AreaChart data={data} margin={margin}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="label" tick={tick} axisLine={{ stroke: GRID }} tickLine={false} minTickGap={18} />
          <YAxis tick={tick} axisLine={false} tickLine={false} width={48} tickFormatter={(v: number) => cf.format(v)} />
          <Tooltip content={<Tip />} cursor={{ stroke: AXIS, strokeWidth: 1 }} />
          <Area
            dataKey="revenue" type="linear" stroke={REVENUE} strokeWidth={2} fill={REVENUE} fillOpacity={0.1}
            dot={data.length === 1 ? { r: 4, fill: REVENUE } : false}
            activeDot={{ r: 5, fill: REVENUE, stroke: "#fff", strokeWidth: 2 }} isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function ReportBody({ report }: { report: Report }) {
  const { allTime, current: c, previous: p, checkouts } = report;
  const label = RANGE_LABELS[report.range];
  const versus = label.before;
  const kept = c.orders - c.cancelled;
  const keptBefore = p ? p.orders - p.cancelled : 0;
  const trend = report.trend.map((t) => ({ ...t, label: bucketLabel(t.key, report.bucket) }));
  const per = { hour: "hour", day: "day", month: "month" }[report.bucket];

  return (
    <div className="flex flex-col gap-8">
      <section>
        <h2 className="m-0 mb-3 text-[15px] font-semibold text-[#0c2747]">Whole store, all time<Bn>শুরু থেকে এখন পর্যন্ত</Bn></h2>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
          <Tile label="Total orders" bn="মোট অর্ডার" value={num(allTime.orders)} />
          <Tile label="Revenue" bn="মোট বিক্রি" value={tk(allTime.revenue)} note="without cancelled" />
          <Tile label="Pending orders" bn="পেন্ডিং অর্ডার" value={num(allTime.pending)} />
          <Tile label="Cancelled orders" bn="বাতিল অর্ডার" value={num(allTime.cancelled)} note={`${pct(share(allTime.cancelled, allTime.orders))} of all orders`} />
          <Tile label="Total customers" bn="মোট কাস্টমার" value={num(allTime.customers)} />
        </div>
        {(allTime.latePending > 0 || allTime.confirmed > 0 || allTime.openCheckouts > 0) && (
          <div className="mt-4 rounded-2xl border border-[#f0d9ae] bg-[#fdf6e9] px-5 py-4 text-[13px] text-[#7a4a06]">
            <strong className="font-semibold">To do now{BANGLA && <span className="bn"> · এখন করণীয়</span>}</strong>
            <ul className="m-0 mt-1.5 flex list-none flex-wrap gap-x-6 gap-y-1 p-0">
              {allTime.latePending > 0 && <li>{num(allTime.latePending)} pending for over 24 hours</li>}
              {allTime.confirmed > 0 && <li>{num(allTime.confirmed)} confirmed, not shipped yet</li>}
              {allTime.openCheckouts > 0 && <li>{num(allTime.openCheckouts)} unfinished checkouts not called yet</li>}
            </ul>
          </div>
        )}
      </section>

      <section>
        <h2 className="m-0 text-[15px] font-semibold text-[#0c2747]">{report.range === "all" || report.range === "today" ? label.en : `Last ${label.en}`}<Bn>{label.bn}</Bn></h2>
        <p className="m-0 mb-3 mt-1 text-[12px] text-[#6b7689]">
          {p ? `Arrows compare with ${versus}.` : report.range === "all" ? "Everything since the first order." : "No full earlier period to compare with yet."}
        </p>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <Tile label="Orders" bn="অর্ডার" value={num(c.orders)} change={<Change now={c.orders} before={p?.orders} good="up" versus={versus} />} note={`${num(c.pending)} still pending`} />
          <Tile label="Revenue" bn="বিক্রি" value={tk(c.revenue)} change={<Change now={c.revenue} before={p?.revenue} good="up" versus={versus} />} note={c.deliveryFees ? `plus ${tk(c.deliveryFees)} delivery fees` : undefined} />
          <Tile label="Average order" bn="গড় অর্ডার" value={kept ? tk(c.revenue / kept) : "-"} change={p && kept > 0 && keptBefore > 0 ? <Change now={c.revenue / kept} before={p.revenue / keptBefore} good="up" versus={versus} /> : undefined} />
          <Tile label="Items sold" bn="বিক্রি হওয়া পণ্য" value={num(c.units)} change={<Change now={c.units} before={p?.units} good="up" versus={versus} />} />
          <Tile label="Cancelled" bn="বাতিল" value={c.orders ? pct(share(c.cancelled, c.orders)) : "-"} change={p && p.orders > 0 && c.orders > 0 ? <Change now={share(c.cancelled, c.orders)} before={share(p.cancelled, p.orders)} good="down" points versus={versus} /> : undefined} note={`${num(c.cancelled)} orders, ${tk(c.cancelledValue)} lost`} />
          <Tile label="New customers" bn="নতুন কাস্টমার" value={num(c.newCustomers)} change={<Change now={c.newCustomers} before={p?.newCustomers} good="up" versus={versus} />} note={`of ${num(c.customers)} who ordered`} />
          <Tile label="Repeat customers" bn="পুরনো কাস্টমার" value={num(c.repeatCustomers)} note={`${pct(share(c.repeatCustomers, c.customers))} have ordered more than once`} />
          <Tile label="Checkouts finished" bn="সম্পন্ন চেকআউট" value={checkouts.started ? pct(share(checkouts.completed, checkouts.started)) : "-"} note={checkouts.started ? `${num(checkouts.completed)} of ${num(checkouts.started)} started` : "none started"} />
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Panel title={`Orders per ${per}`} bn="অর্ডারের চার্ট" note="All orders, including cancelled">{c.orders ? <OrderColumns data={trend} name={`Orders per ${per}`} /> : <Empty />}</Panel>
        <Panel title={`Revenue per ${per}`} bn="বিক্রির চার্ট" note="In taka, without cancelled orders">{c.orders ? <RevenueArea data={trend} /> : <Empty />}</Panel>
      </div>
      {c.orders > 0 && (
        <details className="-mt-4 text-[13px] text-[#4e5768]">
          <summary className="w-fit cursor-pointer font-semibold">Show these numbers as a table</summary>
          <div className="mt-3 max-h-80 overflow-auto rounded-2xl border border-[#e3e8ef] bg-white">
            <table className="w-full border-collapse text-[13px]">
              <thead><tr className="text-left"><th className="px-4 py-2.5 capitalize">{per}</th><th className="px-4 py-2.5 text-right">Orders</th><th className="px-4 py-2.5 text-right">Cancelled</th><th className="px-4 py-2.5 text-right">Revenue</th></tr></thead>
              <tbody>
                {[...trend].reverse().map((t) => (
                  <tr key={t.key} className="border-t border-[#e3e8ef] tabular-nums">
                    <td className="px-4 py-2">{t.label}</td>
                    <td className="px-4 py-2 text-right">{num(t.orders)}</td>
                    <td className="px-4 py-2 text-right">{num(t.cancelled)}</td>
                    <td className="px-4 py-2 text-right">{tk(t.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}

      <Panel title="Best-selling products" bn="সবচেয়ে বেশি বিক্রি হওয়া প্রোডাক্ট" note="Top 10 by revenue. If one product is cancelled much more than the others, check its photos, sizes and price.">
        {report.products.length === 0 ? <Empty /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-[13px]">
              <thead><tr className="text-left"><th className="px-3 py-2.5">Product</th><th className="px-3 py-2.5 text-right">Orders</th><th className="px-3 py-2.5 text-right">Items sold</th><th className="px-3 py-2.5 text-right">Revenue</th><th className="px-3 py-2.5 text-right">Cancelled</th></tr></thead>
              <tbody>
                {report.products.map((row, i) => (
                  <tr key={i} className="border-t border-[#e3e8ef] tabular-nums text-[#4e5768]">
                    <td className="px-3 py-2.5 text-[#0c2747]">{row.name}</td>
                    <td className="px-3 py-2.5 text-right">{num(row.orders)}</td>
                    <td className="px-3 py-2.5 text-right">{num(row.units)}</td>
                    <td className="px-3 py-2.5 text-right font-semibold text-[#0c2747]">{tk(row.revenue)}</td>
                    <td className="px-3 py-2.5 text-right">{pct(share(row.cancelled, row.orders))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Panel title="Order status" bn="অর্ডারের অবস্থা"><RankBars rows={report.statuses.map((s) => ({ name: STATUS_LABELS[s.name] ?? s.name, value: s.count }))} whole={c.orders} /></Panel>
        <Panel title="Revenue by category" bn="ক্যাটাগরি অনুযায়ী বিক্রি"><RankBars rows={report.categories.map((x) => ({ name: x.name, value: x.revenue }))} format={tk} color={REVENUE} whole={c.revenue} /></Panel>
        <Panel title="Sizes sold" bn="কোন সাইজ বেশি বিক্রি"><RankBars rows={report.sizes.map((x) => ({ name: x.name, value: x.count }))} whole={c.units} /></Panel>
        <Panel title="Orders by district" bn="কোন জেলা থেকে অর্ডার" note={c.orders ? `Guessed from the address. Found in ${num(c.orders - report.unknownDistrict)} of ${num(c.orders)} orders.` : undefined}>
          <RankBars rows={report.districts.map((x) => ({ name: x.name, value: x.count }))} whole={c.orders} />
        </Panel>
        <Panel title="Unfinished checkouts" bn="অসম্পূর্ণ অর্ডার" note="What happened after people typed their phone number">
          {checkouts.started === 0 ? <Empty>No checkouts started in this period.</Empty> : (
            <RankBars whole={checkouts.started} rows={[{ name: "Finished the order", value: checkouts.completed }, { name: "Left, not called yet", value: checkouts.open }, { name: "Left, called", value: checkouts.contacted }, { name: "Left, dismissed", value: checkouts.dismissed }]} />
          )}
        </Panel>
        <Panel title="Products with no sales" bn="যেসব প্রোডাক্ট বিক্রি হয়নি" note={report.unsold.total ? `${num(report.unsold.total)} active ${report.unsold.total === 1 ? "product" : "products"} in this period` : undefined}>
          {report.unsold.total === 0 ? <Empty>Every active product sold.</Empty> : (
            <ul className="m-0 flex list-none flex-col gap-2 p-0 text-[13px] text-[#4e5768]">
              {report.unsold.names.map((name, i) => <li key={i} className="truncate" title={name}>{name}</li>)}
              {report.unsold.total > report.unsold.names.length && <li className="text-[#6b7689]">and {num(report.unsold.total - report.unsold.names.length)} more</li>}
            </ul>
          )}
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Panel title="Busiest hours" bn="কোন সময়ে বেশি অর্ডার" note="Dhaka time. Useful for timing ads and phone calls.">{c.orders ? <OrderColumns height={200} name="Orders by hour of the day" data={report.hours.map((orders, h) => ({ label: hourLabel(h), orders }))} /> : <Empty />}</Panel>
        <Panel title="Busiest days" bn="সপ্তাহের কোন দিন বেশি অর্ডার" note="Orders by day of the week">{c.orders ? <OrderColumns height={200} name="Orders by day of the week" data={report.weekdays.map((orders, d) => ({ label: WEEKDAYS[d], orders }))} /> : <Empty />}</Panel>
      </div>
    </div>
  );
}

export function StoreReport() {
  const [range, setRange] = useState<StoreRange>("30d");
  const [reloadKey, setReloadKey] = useState(0);
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    // Deferred so setState never runs synchronously inside the effect body.
    void Promise.resolve().then(async () => {
      if (controller.signal.aborted) return;
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/admin/analytics/store?range=${range}`, { cache: "no-store", signal: controller.signal });
        const json = await res.json().catch(() => null);
        if (!res.ok || !json) throw new Error(json?.error || "Could not load the store report");
        setReport(json as Report);
      } catch (e) {
        if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "Could not load the store report");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    });
    return () => controller.abort();
  }, [range, reloadKey]);

  return (
    <div className="p-4 sm:p-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="m-0 font-display text-3xl font-extrabold uppercase tracking-[.01em] text-[#0c2747]">Analytics</h1>
          <p className="mt-1 text-sm text-[#6b7689]">
            Orders, sales and customers
            {report && `, updated ${new Date(report.generatedAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Dhaka" })}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Period" className="flex flex-wrap overflow-hidden rounded-lg border border-[#e3e8ef] bg-white">
            {STORE_RANGES.map((r) => (
              <button
                key={r} type="button" aria-pressed={range === r} onClick={() => setRange(r)}
                className={`px-3 py-2 text-xs font-semibold transition-colors ${range === r ? "bg-[#1d63c9] text-white" : "text-[#4e5768] hover:bg-[#f1f4f8]"}`}
              >
                {RANGE_LABELS[r].en}
              </button>
            ))}
          </div>
          <button
            type="button" onClick={() => setReloadKey((k) => k + 1)} disabled={loading}
            className="rounded-lg border border-[#e3e8ef] bg-white px-3 py-2 text-xs font-semibold text-[#4e5768] transition-colors hover:bg-[#f1f4f8] disabled:opacity-50"
          >
            {loading ? "Loading…" : "Refresh"}
          </button>
        </div>
      </div>

      {error && <div role="alert" className="mb-6 rounded-2xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}
      {report ? (
        <div aria-busy={loading} className={`transition-opacity ${loading ? "opacity-60" : ""}`}><ReportBody report={report} /></div>
      ) : (
        !error && <div className="rounded-2xl border border-[#e3e8ef] bg-white p-10 text-center text-sm text-[#6b7689]">Loading analytics…</div>
      )}
      <ExternalSources days={EXTERNAL_DAYS[range]} reloadKey={reloadKey} />
    </div>
  );
}
