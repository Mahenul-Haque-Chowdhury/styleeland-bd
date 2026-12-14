import { NextResponse } from "next/server";
import { getFreeDeliverySlots } from "@/lib/products";

// Public: the slots of products flagged for free delivery, so the cart
// (a client component) can tell whether its items ship free.
export async function GET() {
  try {
    const slots = await getFreeDeliverySlots();
    // Short CDN cache: repeat calls are served by the edge instead of running
    // a function. An admin change to free delivery shows within ~2 minutes.
    return NextResponse.json(
      { slots },
      { headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=600" } }
    );
  } catch {
    return NextResponse.json({ slots: [] });
  }
}
