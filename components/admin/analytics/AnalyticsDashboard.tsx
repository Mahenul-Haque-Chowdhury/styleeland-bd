"use client";

import { useEffect, useState } from "react";
import type { AnalyticsResponse, NamedCount, SourceStatus } from "@/lib/analytics/types";
import { SessionsRevenueChart, FunnelChart, DistributionDonut } from "./Charts";

const nf = new Intl.NumberFormat("en-US");
const pf = (n: number) => `${(n * 100).toFixed(1)}%`;
const money = (n: number, ccy = "USD") =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: ccy, maximumFractionDigits: 0 }).format(n);

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-[#e3e8ef] bg-white ${className}`}>{children}</div>
  );
}

function Kpi({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <Card className="admin-kpi p-5">
      <div className="text-[11px] font-semibold uppercase tracking-[.14em] text-[#6b7689]">{label}</div>
      <div className="mt-2 font-display text-[26px] font-extrabold text-[#0c2747]">{value}</div>
      {sub && <div className="mt-1 text-xs text-[#6b7689]">{sub}</div>}
    </Card>
  );
}

type SourceState = "connected" | "off" | "failed";

function state(source: SourceStatus<unknown> | undefined): SourceState | null {
  if (!source) return null;
  return !source.configured ? "off" : source.ok ? "connected" : "failed";
}

/** Small closed box in the page corner: which outside services are linked, and how to link them. */
function Connections({ data, fetchError }: { data: AnalyticsResponse | null; fetchError: string | null }) {
  const sources = [
    { name: "Google Analytics", status: data?.ga4, hint: "Add GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY and GA4_PROPERTY_ID, then give the service account Viewer access in GA4." },
    { name: "Search Console", status: data?.searchConsole, hint: "Add SEARCH_CONSOLE_SITE_URL and give the same Google service account access in Search Console." },
    { name: "Meta Ads", status: data?.meta, hint: "Add META_SYSTEM_USER_TOKEN and META_AD_ACCOUNT_ID (starts with act_). The system user needs ads_read and read_insights." },
  ];
  const connected = sources.filter((s) => state(s.status) === "connected").length;
  return (
    <details className="ml-auto mt-8 w-fit max-w-full text-[12px] text-[#6b7689]">
      <summary className="ml-auto w-fit cursor-pointer rounded-lg px-2 py-1 hover:text-[#0c2747]">Connections{data ? ` ${connected}/${sources.length}` : ""}</summary>
      <ul className="m-0 mt-2 flex max-w-md list-none flex-col gap-3 rounded-2xl border border-[#e3e8ef] bg-white p-4">
        {fetchError && <li className="text-rose-700">{fetchError}</li>}
        {sources.map(({ name, status, hint }) => {
          const now = state(status);
          return (
            <li key={name}>
              <span className="font-semibold text-[#0c2747]">{name}</span>: {now === "connected" ? "connected" : now === "failed" ? "connected, but the last request failed" : now === "off" ? "not connected" : "checking"}
              {now === "off" && <div className="mt-0.5 wrap-break-word leading-relaxed">{hint}</div>}
              {status?.configured && !status.ok && <div className="mt-0.5 wrap-break-word leading-relaxed">{status.error}</div>}
            </li>
          );
        })}
      </ul>
    </details>
  );
}

function RankedList({ title, items, hint }: { title: string; items: NamedCount[]; hint?: string }) {
  return (
    <Card className="p-5">
      <div className="flex items-baseline justify-between">
        <h3 className="m-0 text-sm font-bold uppercase tracking-[.14em] text-[#0c2747]">{title}</h3>
        {hint && <span className="text-[11px] text-[#9aa4b4]">{hint}</span>}
      </div>
      <ul className="mt-4 flex flex-col gap-2.5">
        {items.length === 0 && <li className="text-xs text-[#6b7689]">No data for this range.</li>}
        {items.map((it, i) => (
          <li key={i} className="flex items-center justify-between gap-3 text-sm">
            <span className="min-w-0 truncate text-[#4e5768]">{it.name}</span>
            <span className="flex shrink-0 items-center gap-2">
              {it.extra && <span className="text-[11px] text-[#9aa4b4]">{it.extra}</span>}
              <span className="font-semibold tabular-nums text-[#0c2747]">{nf.format(it.count)}</span>
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function connected<T>(s: SourceStatus<T> | undefined): T | null {
  return s?.configured && s.ok ? s.data : null;
}

/** Visitor and ad numbers from outside services. Shows nothing until one is connected. */
export function ExternalSources({ days, reloadKey }: { days: number; reloadKey: number }) {
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);

  useEffect(() => {
    const refresh = reloadKey > 0;
    let cancelled = false;

    // Deferred to a microtask so the setState calls aren't synchronous in the
    // effect body (matches the fetch pattern used elsewhere in the codebase).
    const run = async () => {
      if (cancelled) return;
      setFetchError(null);
      try {
        const res = await fetch(
          `/api/admin/analytics?days=${days}${refresh ? "&refresh=1" : ""}`
        );
        if (!res.ok) throw new Error(`Server responded ${res.status}`);
        const json = (await res.json()) as AnalyticsResponse;
        if (!cancelled) setData(json);
      } catch (e) {
        if (!cancelled) {
          setFetchError(e instanceof Error ? e.message : "Could not load analytics");
        }
      }
    };

    void Promise.resolve().then(run);

    return () => {
      cancelled = true;
    };
  }, [days, reloadKey]);

  const ga4 = connected(data?.ga4);
  const meta = connected(data?.meta);
  const sc = connected(data?.searchConsole);

  return (
    <>
      {(ga4 || meta || sc) && (
        <div className="mt-10 flex flex-col gap-8">
          <div>
            <h2 className="m-0 text-[15px] font-semibold text-[#0c2747]">Visitors and ads</h2>
            <p className="m-0 mt-1 text-[12px] text-[#6b7689]">Last {days} days, updated every 20 minutes</p>
          </div>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 xl:grid-cols-6">
            {ga4 && (
              <>
                <Kpi label="Sessions" value={nf.format(ga4.totals.sessions)} />
                <Kpi label="Users" value={nf.format(ga4.totals.users)} />
                <Kpi label="Revenue (GA4)" value={money(ga4.totals.revenue)} sub={`${nf.format(ga4.totals.purchases)} purchases`} />
                <Kpi label="Conv. rate" value={pf(ga4.totals.conversionRate)} />
              </>
            )}
            {meta && (
              <>
                <Kpi label="Ad spend" value={money(meta.totals.spend, meta.currency)} sub={`ROAS ${meta.totals.roas.toFixed(2)}x`} />
                <Kpi label="Meta purchases" value={nf.format(meta.totals.purchases)} sub={money(meta.totals.purchaseValue, meta.currency)} />
              </>
            )}
            {sc && (
              <>
                <Kpi label="Search clicks" value={nf.format(sc.totals.clicks)} sub={`${pf(sc.totals.ctr)} of views`} />
                <Kpi label="Search views" value={nf.format(sc.totals.impressions)} sub={`Average position ${sc.totals.position.toFixed(1)}`} />
              </>
            )}
          </div>
          {ga4 && (
            <>
              <section>
                <SectionLabel>Sessions &amp; revenue</SectionLabel>
                <Card className="p-5"><SessionsRevenueChart data={ga4.timeseries} /></Card>
              </section>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <section>
                  <SectionLabel>Conversion funnel</SectionLabel>
                  <Card className="p-5"><FunnelChart steps={ga4.funnel} /></Card>
                </section>
                <section>
                  <SectionLabel>Traffic sources</SectionLabel>
                  <Card className="p-5"><DistributionDonut items={ga4.trafficSources} /></Card>
                </section>
              </div>
            </>
          )}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {ga4 && <RankedList title="Top pages" items={ga4.topPages} />}
            {sc && <RankedList title="Top search queries" items={sc.topQueries} hint="Search Console" />}
            {meta && <RankedList title="Top campaigns by purchases" items={meta.topCampaigns} />}
          </div>
        </div>
      )}
      <Connections data={data} fetchError={fetchError} />
    </>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-3 text-sm font-bold uppercase tracking-[.14em] text-[#0c2747]">{children}</h2>
  );
}
