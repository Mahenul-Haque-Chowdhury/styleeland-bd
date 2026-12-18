import { NextRequest, NextResponse } from "next/server";
import { unstable_cache, revalidateTag } from "next/cache";
import { ga4Configured, fetchGa4 } from "@/lib/analytics/ga4";
import { metaConfigured, fetchMeta } from "@/lib/analytics/meta";
import { searchConsoleConfigured, fetchSearchConsole } from "@/lib/analytics/searchConsole";
import { isoDaysAgo } from "@/lib/analytics/google";
import type { AnalyticsResponse, SourceStatus } from "@/lib/analytics/types";
import { guard } from "@/lib/adminSession";

// Vendor APIs are slow and rate-limited. Cache each (source, range) combination
// for 20 minutes; the dashboard's "Refresh" button hits ?refresh=1 to bust the
// tag. This also keeps us to a few upstream calls per window rather than one
// per page load.
const CACHE_TAG = "admin-analytics";
const TTL = 20 * 60;

const ALLOWED_DAYS = [7, 14, 30, 90];

async function settle<T>(
  configured: boolean,
  fn: () => Promise<T>
): Promise<SourceStatus<T>> {
  if (!configured) return { configured: false };
  try {
    return { configured: true, ok: true, data: await fn() };
  } catch (err) {
    console.error("[analytics]", err);
    const error = err instanceof Error ? err.message : "Request failed";
    return { configured: true, ok: false, error };
  }
}

const cachedGa4 = (days: number) =>
  unstable_cache(() => fetchGa4(days), ["analytics-ga4", String(days)], {
    tags: [CACHE_TAG],
    revalidate: TTL,
  })();

const cachedMeta = (days: number) =>
  unstable_cache(() => fetchMeta(days), ["analytics-meta", String(days)], {
    tags: [CACHE_TAG],
    revalidate: TTL,
  })();

const cachedSearchConsole = (days: number) =>
  unstable_cache(() => fetchSearchConsole(days), ["analytics-sc", String(days)], {
    tags: [CACHE_TAG],
    revalidate: TTL,
  })();

export async function GET(req: NextRequest) {
  const denied = await guard(req);
  if (denied) return denied;
  const url = new URL(req.url);
  const daysParam = Number(url.searchParams.get("days"));
  const days = ALLOWED_DAYS.includes(daysParam) ? daysParam : 14;

  if (url.searchParams.get("refresh") === "1") {
    revalidateTag(CACHE_TAG, { expire: 0 });
  }

  const [ga4, meta, searchConsole] = await Promise.all([
    settle(ga4Configured(), () => cachedGa4(days)),
    settle(metaConfigured(), () => cachedMeta(days)),
    settle(searchConsoleConfigured(), () => cachedSearchConsole(days)),
  ]);

  const body: AnalyticsResponse = {
    range: { days, startDate: isoDaysAgo(days), endDate: isoDaysAgo(0) },
    ga4,
    meta,
    searchConsole,
  };

  return NextResponse.json(body, {
    headers: { "Cache-Control": "no-store" },
  });
}
