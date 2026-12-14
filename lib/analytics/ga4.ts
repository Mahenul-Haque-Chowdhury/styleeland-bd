import { getGoogleAccessToken, googleConfigured, isoDaysAgo } from "./google";
import type { Ga4Data, FunnelStep, NamedCount, TimeseriesPoint } from "./types";

const GA4_ENDPOINT = (propertyId: string) =>
  `https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`;

export function ga4Configured(): boolean {
  return googleConfigured() && Boolean(process.env.GA4_PROPERTY_ID);
}

type RunReportBody = {
  dateRanges: { startDate: string; endDate: string }[];
  dimensions?: { name: string }[];
  metrics?: { name: string }[];
  orderBys?: unknown[];
  limit?: number;
  dimensionFilter?: unknown;
  keepEmptyRows?: boolean;
};

type GaRow = { dimensionValues?: { value: string }[]; metricValues?: { value: string }[] };
type GaResponse = { rows?: GaRow[] };

async function runReport(body: RunReportBody): Promise<GaResponse> {
  const propertyId = process.env.GA4_PROPERTY_ID!;
  const token = await getGoogleAccessToken();
  const res = await fetch(GA4_ENDPOINT(propertyId), {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`GA4 API ${res.status}: ${text.slice(0, 300)}`);
  }
  return res.json();
}

const num = (v: string | undefined) => (v ? Number(v) || 0 : 0);

// GA4 event names vary by setup (GA4 auto-events vs. a GTM/Meta mapping). Accept
// the common aliases for each funnel step and sum whatever is present.
const FUNNEL: { key: string; label: string; events: string[] }[] = [
  { key: "view", label: "Page views", events: ["page_view", "PageView"] },
  { key: "item", label: "Product views", events: ["view_item", "ViewContent"] },
  { key: "cart", label: "Add to cart", events: ["add_to_cart", "AddToCart"] },
  { key: "checkout", label: "Checkout", events: ["begin_checkout", "InitiateCheckout"] },
  { key: "purchase", label: "Purchases", events: ["purchase", "Purchase"] },
];

export async function fetchGa4(days: number): Promise<Ga4Data> {
  const startDate = isoDaysAgo(days);
  const endDate = isoDaysAgo(0);
  const dateRanges = [{ startDate, endDate }];

  const [totalsRes, tsRes, eventsRes, pagesRes, sourcesRes] = await Promise.all([
    runReport({
      dateRanges,
      metrics: [
        { name: "sessions" },
        { name: "totalUsers" },
        { name: "screenPageViews" },
        { name: "purchaserRate" },
        { name: "totalRevenue" },
        { name: "transactions" },
      ],
    }),
    runReport({
      dateRanges,
      dimensions: [{ name: "date" }],
      metrics: [{ name: "sessions" }, { name: "totalRevenue" }],
      orderBys: [{ dimension: { dimensionName: "date" } }],
      keepEmptyRows: true,
    }),
    runReport({
      dateRanges,
      dimensions: [{ name: "eventName" }],
      metrics: [{ name: "eventCount" }],
      limit: 200,
    }),
    runReport({
      dateRanges,
      dimensions: [{ name: "pagePath" }],
      metrics: [{ name: "screenPageViews" }],
      orderBys: [{ metric: { metricName: "screenPageViews" }, desc: true }],
      limit: 8,
    }),
    runReport({
      dateRanges,
      dimensions: [{ name: "sessionDefaultChannelGroup" }],
      metrics: [{ name: "sessions" }],
      orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
      limit: 8,
    }),
  ]);

  const t = totalsRes.rows?.[0]?.metricValues ?? [];
  const sessions = num(t[0]?.value);
  const users = num(t[1]?.value);
  const pageviews = num(t[2]?.value);
  const revenue = num(t[4]?.value);
  const purchases = num(t[5]?.value);

  const timeseries: TimeseriesPoint[] = (tsRes.rows ?? [])
    .map((r) => {
      const raw = r.dimensionValues?.[0]?.value ?? ""; // yyyymmdd
      const date =
        raw.length === 8 ? `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}` : raw;
      return {
        date,
        sessions: num(r.metricValues?.[0]?.value),
        revenue: num(r.metricValues?.[1]?.value),
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date));

  const eventCounts = new Map<string, number>();
  for (const r of eventsRes.rows ?? []) {
    eventCounts.set(r.dimensionValues?.[0]?.value ?? "", num(r.metricValues?.[0]?.value));
  }
  const funnel: FunnelStep[] = FUNNEL.map((step) => ({
    key: step.key,
    label: step.label,
    count: step.events.reduce((sum, e) => sum + (eventCounts.get(e) ?? 0), 0),
  }));

  const topPages: NamedCount[] = (pagesRes.rows ?? []).map((r) => ({
    name: r.dimensionValues?.[0]?.value ?? "(not set)",
    count: num(r.metricValues?.[0]?.value),
  }));

  const trafficSources: NamedCount[] = (sourcesRes.rows ?? []).map((r) => ({
    name: r.dimensionValues?.[0]?.value ?? "(not set)",
    count: num(r.metricValues?.[0]?.value),
  }));

  return {
    totals: {
      sessions,
      users,
      pageviews,
      purchases,
      revenue,
      conversionRate: sessions > 0 ? purchases / sessions : 0,
    },
    timeseries,
    funnel,
    topPages,
    trafficSources,
  };
}
