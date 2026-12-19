/** Shapes returned by /api/admin/analytics/store. Totals only: no customer
 *  names, phones or addresses ever leave the server through this report. */

export const STORE_RANGES = ["today", "7d", "30d", "90d", "12m", "all"] as const;
export type StoreRange = (typeof STORE_RANGES)[number];

export type PeriodTotals = {
  orders: number;
  /** Product value of orders that were not cancelled. Delivery fees are separate. */
  revenue: number;
  units: number;
  pending: number;
  cancelled: number;
  cancelledValue: number;
  deliveryFees: number;
  customers: number;
  newCustomers: number;
  repeatCustomers: number;
};

export type ProductRow = { name: string; orders: number; units: number; revenue: number; cancelled: number };
export type CountRow = { name: string; count: number };
export type TrendPoint = { key: string; orders: number; revenue: number; cancelled: number };

export type StoreReport = {
  range: StoreRange;
  bucket: "hour" | "day" | "month";
  generatedAt: string;
  allTime: {
    orders: number; revenue: number; pending: number; confirmed: number; cancelled: number; customers: number;
    /** Pending for more than 24 hours. */
    latePending: number;
    /** Unfinished checkouts nobody has followed up yet. */
    openCheckouts: number;
  };
  current: PeriodTotals;
  /** Same length of time just before, or null when the shop has no full earlier period. */
  previous: PeriodTotals | null;
  trend: TrendPoint[];
  statuses: CountRow[];
  products: ProductRow[];
  unsold: { total: number; names: string[] };
  categories: { name: string; revenue: number }[];
  sizes: CountRow[];
  districts: CountRow[];
  unknownDistrict: number;
  hours: number[]; // 24 values, Dhaka time
  weekdays: number[]; // Saturday first
  checkouts: { started: number; completed: number; open: number; contacted: number; dismissed: number };
};
