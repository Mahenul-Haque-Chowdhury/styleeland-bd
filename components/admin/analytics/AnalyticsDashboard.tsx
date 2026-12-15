"use client";

import { useEffect, useState } from "react";
import type { AnalyticsResponse, NamedCount, SourceStatus } from "@/lib/analytics/types";
import { SessionsRevenueChart, FunnelChart, DistributionDonut } from "./Charts";

const RANGES = [7, 14, 30, 90];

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

function NotConfigured({ source, hint }: { source: string; hint: string }) {
  return (
    <Card className="p-5">
      <div className="text-sm font-bold text-[#0c2747]">{source} not connected</div>
      <p className="mt-1.5 text-xs leading-relaxed text-[#6b7689]">{hint}</p>
    </Card>
  );
}

function SourceError({ source, error }: { source: string; error: string }) {
  return (
    <Card className="border-amber-400/25 bg-amber-400/5 p-5">
      <div className="text-sm font-bold text-amber-700">{source} request failed</div>
      <p className="mt-1.5 wrap-break-word text-xs leading-relaxed text-amber-200/70">{error}</p>
    </Card>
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

function ok<T>(s: SourceStatus<T>): s is { configured: true; ok: true; data: T } {
  return s.configured && s.ok;
}

export function AnalyticsDashboard() {
  const [days, setDays] = useState(14);
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  // Bumped to trigger a re-fetch (used by the Refresh button).
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const refresh = reloadKey > 0;
    let cancelled = false;

    // Deferred to a microtask so the setState calls aren't synchronous in the
    // effect body (matches the fetch pattern used elsewhere in the codebase).
    const run = async () => {
      if (cancelled) return;
      if (refresh) setRefreshing(true);
      else setLoading(true);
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
      } finally {
        if (!cancelled) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    };

    void Promise.resolve().then(run);

    return () => {
      cancelled = true;
    };
  }, [days, reloadKey]);

  const ga4 = data?.ga4;
  const meta = data?.meta;
  const sc = data?.searchConsole;

  return (
    <div className="p-4 sm:p-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="m-0 font-display text-3xl font-extrabold uppercase tracking-[.01em] text-[#0c2747]">
            Analytics
          </h1>
          <p className="mt-1 text-sm text-[#6b7689]">
            GA4, Meta Ads and Search Console, cached for 20 minutes
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex overflow-hidden rounded-lg border border-[#e3e8ef]">
            {RANGES.map((r) => (
              <button
                key={r}
                onClick={() => setDays(r)}
                className={`px-3 py-2 text-xs font-semibold transition-colors ${
                  days === r ? "bg-accent/15 text-accent" : "text-[#6b7689] hover:bg-[#f1f4f8] hover:text-[#0c2747]"
                }`}
              >
                {r}d
              </button>
            ))}
          </div>
          <button
            onClick={() => setReloadKey((k) => k + 1)}
            disabled={refreshing}
            className="rounded-lg border border-[#e3e8ef] px-3 py-2 text-xs font-semibold text-[#4e5768] transition-colors hover:bg-[#f1f4f8] hover:text-[#0c2747] disabled:opacity-50"
          >
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </div>

      {fetchError && (
        <div className="mb-6 rounded-2xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-700">
          {fetchError}
        </div>
      )}

      {loading && !data && (
        <div className="rounded-2xl border border-[#e3e8ef] bg-white p-10 text-center text-sm text-[#6b7689]">
          Loading analytics…
        </div>
      )}

      {data && (
        <div className="flex flex-col gap-8">
          {/* KPI ROW */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 xl:grid-cols-6">
            {ok(ga4!) ? (
              <>
                <Kpi label="Sessions" value={nf.format(ga4!.data.totals.sessions)} />
                <Kpi label="Users" value={nf.format(ga4!.data.totals.users)} />
                <Kpi
                  label="Revenue (GA4)"
                  value={money(ga4!.data.totals.revenue)}
                  sub={`${nf.format(ga4!.data.totals.purchases)} purchases`}
                />
                <Kpi label="Conv. rate" value={pf(ga4!.data.totals.conversionRate)} />
              </>
            ) : null}
            {ok(meta!) ? (
              <>
                <Kpi
                  label="Ad spend"
                  value={money(meta!.data.totals.spend, meta!.data.currency)}
                  sub={`ROAS ${meta!.data.totals.roas.toFixed(2)}x`}
                />
                <Kpi
                  label="Meta purchases"
                  value={nf.format(meta!.data.totals.purchases)}
                  sub={money(meta!.data.totals.purchaseValue, meta!.data.currency)}
                />
              </>
            ) : null}
          </div>

          {/* TIME SERIES */}
          {ga4 && (
            <section>
              <SectionLabel>Sessions &amp; revenue</SectionLabel>
              {ok(ga4) ? (
                <Card className="p-5">
                  <SessionsRevenueChart data={ga4.data.timeseries} />
                </Card>
              ) : ga4.configured ? (
                <SourceError source="GA4" error={ga4.error} />
              ) : (
                <NotConfigured
                  source="GA4"
                  hint="Add GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY and GA4_PROPERTY_ID to the environment, and grant the service account Viewer access on the GA4 property."
                />
              )}
            </section>
          )}

          {/* FUNNEL + DISTRIBUTION */}
          {ok(ga4!) && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <section>
                <SectionLabel>Conversion funnel</SectionLabel>
                <Card className="p-5">
                  <FunnelChart steps={ga4!.data.funnel} />
                </Card>
              </section>
              <section>
                <SectionLabel>Traffic sources</SectionLabel>
                <Card className="p-5">
                  <DistributionDonut items={ga4!.data.trafficSources} />
                </Card>
              </section>
            </div>
          )}

          {/* LISTS */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {ok(ga4!) && (
              <RankedList title="Top pages" items={ga4!.data.topPages} hint={`Last ${days} days`} />
            )}
            {ok(sc!) ? (
              <RankedList
                title="Top search queries"
                items={sc!.data.topQueries}
                hint="Search Console"
              />
            ) : sc?.configured ? (
              <SourceError source="Search Console" error={sc.error} />
            ) : (
              <NotConfigured
                source="Search Console"
                hint="Add SEARCH_CONSOLE_SITE_URL and reuse the Google service account, granted access on the Search Console property."
              />
            )}
          </div>

          {/* SEARCH CONSOLE TOTALS */}
          {ok(sc!) && (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <Kpi label="SC clicks" value={nf.format(sc!.data.totals.clicks)} />
              <Kpi label="SC impressions" value={nf.format(sc!.data.totals.impressions)} />
              <Kpi label="SC CTR" value={pf(sc!.data.totals.ctr)} />
              <Kpi label="Avg position" value={sc!.data.totals.position.toFixed(1)} />
            </div>
          )}

          {/* META CAMPAIGNS / STATE */}
          {meta && (
            <section>
              <SectionLabel>Meta campaigns</SectionLabel>
              {ok(meta) ? (
                <RankedList title="Top campaigns by purchases" items={meta.data.topCampaigns} />
              ) : meta.configured ? (
                <SourceError source="Meta" error={meta.error} />
              ) : (
                <NotConfigured
                  source="Meta Ads"
                  hint="Add META_SYSTEM_USER_TOKEN and META_AD_ACCOUNT_ID (act_ prefix). The system user needs ads_read + read_insights and must have the ad account and pixel assigned."
                />
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-3 text-sm font-bold uppercase tracking-[.14em] text-[#0c2747]">{children}</h2>
  );
}
