import { getGoogleAccessToken, googleConfigured, isoDaysAgo } from "./google";
import type { SearchConsoleData, NamedCount } from "./types";

export function searchConsoleConfigured(): boolean {
  return googleConfigured() && Boolean(process.env.SEARCH_CONSOLE_SITE_URL);
}

type SearchAnalyticsRow = {
  keys?: string[];
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
};
type SearchAnalyticsResponse = { rows?: SearchAnalyticsRow[] };

async function query(body: Record<string, unknown>): Promise<SearchAnalyticsResponse> {
  const site = process.env.SEARCH_CONSOLE_SITE_URL!;
  const token = await getGoogleAccessToken();
  const res = await fetch(
    `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/searchAnalytics/query`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }
  );
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Search Console API ${res.status}: ${text.slice(0, 300)}`);
  }
  return res.json();
}

export async function fetchSearchConsole(days: number): Promise<SearchConsoleData> {
  // Search Console data lags ~2-3 days; end the window 2 days back so the
  // totals aren't skewed by a partial, still-processing day.
  const startDate = isoDaysAgo(days + 2);
  const endDate = isoDaysAgo(2);
  const base = { startDate, endDate, dataState: "final" as const };

  const [totalsRes, queriesRes, pagesRes] = await Promise.all([
    query(base),
    query({ ...base, dimensions: ["query"], rowLimit: 10 }),
    query({ ...base, dimensions: ["page"], rowLimit: 10 }),
  ]);

  const totalsRow = totalsRes.rows?.[0];
  const totals = {
    clicks: totalsRow?.clicks ?? 0,
    impressions: totalsRow?.impressions ?? 0,
    ctr: totalsRow?.ctr ?? 0,
    position: totalsRow?.position ?? 0,
  };

  const toNamed = (rows: SearchAnalyticsRow[] | undefined): NamedCount[] =>
    (rows ?? []).map((r) => ({
      name: r.keys?.[0] ?? "(not set)",
      count: Math.round(r.clicks),
      extra: `${(r.ctr * 100).toFixed(1)}% CTR · pos ${r.position.toFixed(1)}`,
    }));

  return {
    totals,
    topQueries: toNamed(queriesRes.rows),
    topPages: toNamed(pagesRes.rows),
  };
}
