/**
 * Minimal Steadfast Courier API client (server-only).
 *
 * Credentials come from env: STEADFAST_API_KEY, STEADFAST_SECRET_KEY.
 * STEADFAST_BASE_URL is optional (defaults to the current portal host).
 */
const BASE = (process.env.STEADFAST_BASE_URL || "https://portal.packzy.com/api/v1").replace(/\/$/, "");

export function steadfastConfigured(): boolean {
  return Boolean(process.env.STEADFAST_API_KEY && process.env.STEADFAST_SECRET_KEY);
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  if (!steadfastConfigured()) throw new Error("Steadfast API key and secret are not set");
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      "Api-Key": process.env.STEADFAST_API_KEY!,
      "Secret-Key": process.env.STEADFAST_SECRET_KEY!,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(20000),
  });
  const text = await res.text();
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`Steadfast returned an unexpected response (${res.status})`);
  }
  if (!res.ok) {
    const msg = (data as { message?: string })?.message;
    throw new Error(msg || `Steadfast error (${res.status})`);
  }
  return data as T;
}

export type SteadfastConsignment = {
  consignment_id: number | string;
  invoice: string;
  tracking_code: string;
  status: string;
};

export async function createConsignment(input: {
  invoice: string;
  recipient_name: string;
  recipient_phone: string;
  recipient_address: string;
  cod_amount: number;
  note?: string;
}): Promise<SteadfastConsignment> {
  const data = await call<{ status: number; message?: string; consignment?: SteadfastConsignment; errors?: unknown }>(
    "/create_order",
    { method: "POST", body: JSON.stringify(input) }
  );
  if (data.status !== 200 || !data.consignment) {
    const detail = data.errors ? ` ${JSON.stringify(data.errors)}` : "";
    throw new Error((data.message || "Steadfast rejected the order") + detail);
  }
  return data.consignment;
}

export async function getStatusByConsignment(id: string): Promise<string> {
  const data = await call<{ status: number; delivery_status?: string }>(`/status_by_cid/${encodeURIComponent(id)}`);
  return data.delivery_status || "unknown";
}

export async function getBalance(): Promise<number> {
  const data = await call<{ status: number; current_balance?: number }>("/get_balance");
  return Number(data.current_balance ?? 0);
}

export { trackingUrl, COURIER_STATUS_LABELS } from "./courierLabels";
