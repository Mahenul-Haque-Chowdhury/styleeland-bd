import type { MetaData, NamedCount } from "./types";
import { isoDaysAgo } from "./google";

const API_VERSION = "v21.0";

export function metaConfigured(): boolean {
  return Boolean(process.env.META_SYSTEM_USER_TOKEN && process.env.META_AD_ACCOUNT_ID);
}

type InsightsRow = {
  spend?: string;
  reach?: string;
  impressions?: string;
  clicks?: string;
  ctr?: string;
  account_currency?: string;
  campaign_name?: string;
  actions?: { action_type: string; value: string }[];
  action_values?: { action_type: string; value: string }[];
};
type InsightsResponse = { data?: InsightsRow[]; error?: { message?: string } };

async function insights(path: string, params: Record<string, string>): Promise<InsightsResponse> {
  const token = process.env.META_SYSTEM_USER_TOKEN!;
  const url = new URL(`https://graph.facebook.com/${API_VERSION}/${path}/insights`);
  url.searchParams.set("access_token", token);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);

  const res = await fetch(url);
  const json = (await res.json()) as InsightsResponse;
  if (!res.ok || json.error) {
    throw new Error(`Meta API ${res.status}: ${json.error?.message ?? "request failed"}`);
  }
  return json;
}

const sumAction = (rows: InsightsRow["actions"], type: string) =>
  (rows ?? [])
    .filter((a) => a.action_type === type || a.action_type === `offsite_conversion.fct_${type}`)
    .reduce((s, a) => s + (Number(a.value) || 0), 0);

export async function fetchMeta(days: number): Promise<MetaData> {
  const accountId = process.env.META_AD_ACCOUNT_ID!; // includes act_ prefix
  const timeRange = JSON.stringify({ since: isoDaysAgo(days), until: isoDaysAgo(0) });

  const [accountRes, campaignRes] = await Promise.all([
    insights(accountId, {
      time_range: timeRange,
      fields: "spend,reach,impressions,clicks,ctr,account_currency,actions,action_values",
      level: "account",
    }),
    insights(accountId, {
      time_range: timeRange,
      fields: "campaign_name,spend,actions,action_values",
      level: "campaign",
      limit: "8",
    }),
  ]);

  const a = accountRes.data?.[0] ?? {};
  const spend = Number(a.spend) || 0;
  const purchases = sumAction(a.actions, "purchase");
  const purchaseValue = sumAction(a.action_values, "purchase");

  const topCampaigns: NamedCount[] = (campaignRes.data ?? [])
    .map((row) => ({
      name: row.campaign_name ?? "(unnamed)",
      count: sumAction(row.actions, "purchase"),
      extra: `${row.account_currency ?? ""} ${Number(row.spend || 0).toLocaleString()}`.trim(),
    }))
    .sort((x, y) => y.count - x.count);

  return {
    totals: {
      spend,
      purchases,
      purchaseValue,
      roas: spend > 0 ? purchaseValue / spend : 0,
      reach: Number(a.reach) || 0,
      impressions: Number(a.impressions) || 0,
      clicks: Number(a.clicks) || 0,
      ctr: (Number(a.ctr) || 0) / 100,
    },
    currency: a.account_currency ?? "USD",
    topCampaigns,
  };
}
