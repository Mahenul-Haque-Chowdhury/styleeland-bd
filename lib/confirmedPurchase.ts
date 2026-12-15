import { after } from "next/server";
import type { Order, OrderStatus } from "@prisma/client";
import { sendCapiEvent, capiConfigured } from "@/lib/metaCapi";
import { confirmedPurchaseEventId, splitName, guessCity } from "@/lib/metaEvents";
import { priceToNumber } from "@/lib/products";

// Statuses that mean "this order is real" (not cancelled, not unverified).
export const FULFILLED: OrderStatus[] = ["CONFIRMED", "SHIPPED", "DELIVERED"];

/** Amount the customer pays: `total` is the unit price. */
export function orderAmount(order: Pick<Order, "total" | "qty" | "deliveryFee">): number {
  return (priceToNumber(order.total) || 0) * order.qty + (order.deliveryFee || 0);
}

// COD orders are often cancelled after checkout, but the checkout-time
// Purchase can't be retracted. When an order first becomes real, send a
// ConfirmedPurchase so ad sets can optimise on buyers who don't cancel.
// The ref-derived event_id stops Meta double-counting a re-confirmation.
// Call only on a non-FULFILLED -> FULFILLED transition, inside a request.
export function queueConfirmedPurchase(order: Order, origin: string) {
  if (!capiConfigured()) return;
  const { fn, ln } = splitName(order.name);
  const eventSourceUrl = `${origin}/order/${encodeURIComponent(order.ref)}`;
  after(() =>
    sendCapiEvent({
      eventName: "ConfirmedPurchase",
      eventId: confirmedPurchaseEventId(order.ref),
      eventSourceUrl,
      // No request IP/UA here: this request is the admin's, not the buyer's.
      user: {
        phone: order.phone,
        firstName: fn,
        lastName: ln,
        city: guessCity(order.addr),
        externalId: order.phone,
      },
      customData: {
        value: Math.round(orderAmount(order)),
        currency: "BDT",
        content_type: "product",
        content_ids: [order.productSlot],
        content_name: order.productName,
        num_items: order.qty,
        order_id: order.ref,
      },
    })
  );
}
