/** Shared shapes returned by the analytics API routes and consumed by the
 *  dashboard. Every source can independently be `configured: false`, in which
 *  case the UI shows a "connect this source" card instead of charts. */

export type SourceStatus<T> =
  | { configured: false }
  | { configured: true; ok: true; data: T }
  | { configured: true; ok: false; error: string };

export type TimeseriesPoint = {
  date: string; // yyyy-mm-dd
  sessions: number;
  revenue: number;
};

export type FunnelStep = {
  key: string;
  label: string;
  count: number;
};

export type NamedCount = {
  name: string;
  count: number;
  extra?: string; // e.g. "12.3% CTR" or "pos 4.1"
};

export type Ga4Data = {
  totals: {
    sessions: number;
    users: number;
    pageviews: number;
    purchases: number;
    revenue: number;
    conversionRate: number; // purchases / sessions, as a fraction
  };
  timeseries: TimeseriesPoint[];
  funnel: FunnelStep[];
  topPages: NamedCount[];
  trafficSources: NamedCount[];
};

export type MetaData = {
  totals: {
    spend: number;
    purchases: number;
    purchaseValue: number;
    roas: number;
    reach: number;
    impressions: number;
    clicks: number;
    ctr: number; // fraction
  };
  currency: string;
  topCampaigns: NamedCount[]; // extra = spend formatted
};

export type SearchConsoleData = {
  totals: {
    clicks: number;
    impressions: number;
    ctr: number; // fraction
    position: number;
  };
  topQueries: NamedCount[];
  topPages: NamedCount[];
};

export type AnalyticsResponse = {
  range: { days: number; startDate: string; endDate: string };
  ga4: SourceStatus<Ga4Data>;
  meta: SourceStatus<MetaData>;
  searchConsole: SourceStatus<SearchConsoleData>;
};
