import { NextResponse } from "next/server";
import { guard } from "@/lib/adminSession";
import { apiError } from "@/lib/apiError";
import { getStoreReport } from "@/lib/analytics/store";
import { STORE_RANGES, type StoreRange } from "@/lib/analytics/storeTypes";

export async function GET(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  const asked = new URL(req.url).searchParams.get("range") as StoreRange;
  const range = STORE_RANGES.includes(asked) ? asked : "30d";
  try {
    return NextResponse.json(await getStoreReport(range), { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return apiError(err, "Could not load the store report");
  }
}
