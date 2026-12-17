import { NextRequest, NextResponse, after } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiError } from "@/lib/apiError";
import { rateLimit, clientIp } from "@/lib/rateLimit";
import { sendOrderNotification } from "@/lib/email";
import { sendCapiEvent, capiUserFromRequest, capiConfigured } from "@/lib/metaCapi";
import { purchaseEventId, splitName, guessCity } from "@/lib/metaEvents";
import { priceToNumber } from "@/lib/products";
import { isCheckoutId } from "@/lib/incompleteOrders";
import { isValidBdPhone } from "@/lib/phoneInput";

class CheckoutError extends Error {}
type Item = { productSlot: string; size: string; color: string; qty: number; quotedPrice?: string };

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await req.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error();
    body = parsed as Record<string, unknown>;
  } catch { return NextResponse.json({ error: "Invalid request body" }, { status: 400 }); }

  const { name, phone, addr } = body;
  if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 150) return NextResponse.json({ error: "Enter a name with at least 2 characters" }, { status: 400 });
  if (typeof phone !== "string" || !isValidBdPhone(phone)) return NextResponse.json({ error: "Enter a valid 11-digit phone number" }, { status: 400 });
  if (typeof addr !== "string" || addr.trim().length < 5 || addr.trim().length > 1000) return NextResponse.json({ error: "Enter a delivery address with at least 5 characters" }, { status: 400 });
  const rawItems = body.items === undefined ? [body] : body.items;
  if (!Array.isArray(rawItems) || !rawItems.length || rawItems.length > 20) return NextResponse.json({ error: "A checkout must contain 1 to 20 items" }, { status: 400 });
  const items: Item[] = [];
  for (const item of rawItems) {
    if (!item || typeof item !== "object" || typeof item.productSlot !== "string" || !item.productSlot || item.productSlot.length > 150 || typeof item.size !== "string" || !item.size || item.size.length > 50 || !Number.isInteger(item.qty) || item.qty < 1 || item.qty > 20) {
      return NextResponse.json({ error: "Choose a valid product, size, and quantity" }, { status: 400 });
    }
    items.push({ productSlot: item.productSlot, size: item.size, color: typeof item.color === "string" ? item.color.trim().slice(0, 80) : "", qty: item.qty, quotedPrice: typeof item.quotedPrice === "string" ? item.quotedPrice : typeof item.total === "string" ? item.total : undefined });
  }
  // One request / rate-limit budget for the whole cart, rather than each line.
  if (!(await rateLimit(`order:${clientIp(req)}`, 5, 60_000))) return NextResponse.json({ error: "Too many requests. Please wait a moment and try again." }, { status: 429 });
  const draftId = isCheckoutId(body.checkoutDraftId) ? body.checkoutDraftId : null;
  const deliveryFee = typeof body.deliveryFee === "number" && Number.isFinite(body.deliveryFee) && body.deliveryFee >= 0 && body.deliveryFee <= 1000 ? Math.round(body.deliveryFee) : 0;
  const note = typeof body.note === "string" && body.note.trim() ? body.note.trim().slice(0, 500) : null;

  try {
    const result = await prisma.$transaction(async (tx) => {
      // Serializes reference allocation across server instances, including
      // concurrent retries. No sequence migration or speculative refs needed.
      await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(182774813)`;
      const ids = draftId ? items.map((_, i) => `checkout:${draftId}:${i}`) : [];
      if (ids.length) {
        const existing = await tx.order.findMany({ where: { id: { startsWith: `checkout:${draftId}:` } } });
        if (existing.length) {
          const ordered = ids.map((id) => existing.find((order) => order.id === id));
          if (existing.length !== items.length || ordered.some((order, i) => !order || order.phone !== phone || order.productSlot !== items[i].productSlot || order.size !== items[i].size || order.qty !== items[i].qty || order.name !== name.trim() || order.addr !== addr.trim())) {
            throw new CheckoutError("This checkout has already been submitted. Refresh the page before placing a different order.");
          }
          return { orders: existing.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)), replayed: true };
        }
      }
      const products = await tx.product.findMany({ where: { slot: { in: items.map((item) => item.productSlot) }, active: true } });
      for (const item of items) {
        const product = products.find((p) => p.slot === item.productSlot);
        if (!product) throw new CheckoutError("A product in your cart is no longer available. Please refresh your cart.");
        if (product.sizes.length ? !product.sizes.includes(item.size) || product.outOfStockSizes.includes(item.size) : item.size !== "One Size") throw new CheckoutError(`Please select an available size for ${product.name}.`);
        // Products with 2+ colours need one picked; a single colour is implied.
        if (product.colors.length > 1 && !product.colors.includes(item.color)) throw new CheckoutError(`Please select a colour for ${product.name}.`);
        if (product.colors.length === 1) item.color = product.colors[0];
        if (product.colors.length === 0) item.color = "";
        if (!Number.isFinite(priceToNumber(product.price)) || priceToNumber(product.price) <= 0) throw new CheckoutError("A product price is unavailable. Please contact us for help.");
        // The client price is informational only; the order is always priced from the DB.
        if (item.quotedPrice !== undefined && priceToNumber(item.quotedPrice) !== priceToNumber(product.price)) {
          console.warn("[checkout] Client price differs from DB price", { productSlot: product.slot, productId: product.id, clientPrice: item.quotedPrice, dbPrice: product.price });
        }
      }
      const [max] = await tx.$queryRaw<{ value: number }[]>`SELECT COALESCE(MAX(substring(ref from '^[MS]L-([0-9]+)$')::bigint), 10480)::float8 AS value FROM "Order"`;
      const orders = [];
      for (const [i, item] of items.entries()) {
        const product = products.find((p) => p.slot === item.productSlot)!;
        orders.push(await tx.order.create({ data: {
          ...(draftId ? { id: ids[i] } : {}), ref: `SL-${max.value + (i + 1) * 7}`,
          productSlot: product.slot, productName: product.name, size: item.size, color: item.color, qty: item.qty,
          total: product.price, deliveryFee: i === 0 ? deliveryFee : 0,
          name: name.trim(), phone, addr: addr.trim(), note,
        } }));
      }
      return { orders, replayed: false };
    }, { maxWait: 10000, timeout: 15000 });

    const first = result.orders[0];
    // Lead tracking is optional. Its failure must never roll back a real sale.
    after(async () => {
      if (draftId) {
        try {
          await prisma.incompleteOrder.upsert({ where: { id: draftId },
            create: { id: draftId, phone, name: name.trim(), addr: addr.trim(), status: "CONVERTED" }, update: { status: "CONVERTED" } });
        } catch (err) {
          console.error("[checkout] Could not close incomplete checkout", { code: (err as { code?: string }).code ?? "unknown" });
        }
      }
    });
    if (!result.replayed) {
      after(async () => { await Promise.all(result.orders.map(sendOrderNotification)); });
      if (capiConfigured() && (body.isCheckoutPrimary === true || Array.isArray(body.items))) after(async () => {
        const { fn, ln } = splitName(first.name);
        await sendCapiEvent({ eventName: "Purchase", eventId: purchaseEventId(first.ref),
          eventSourceUrl: typeof body.fbEventSourceUrl === "string" ? body.fbEventSourceUrl : undefined,
          user: capiUserFromRequest(req, { fbp: typeof body.fbp === "string" ? body.fbp : undefined, fbc: typeof body.fbc === "string" ? body.fbc : undefined, phone, firstName: fn, lastName: ln, city: guessCity(first.addr), externalId: phone }),
          customData: {
            value: Math.round(result.orders.reduce((sum, order) => sum + priceToNumber(order.total) * order.qty + order.deliveryFee, 0)),
            currency: "BDT", content_type: "product", content_ids: result.orders.map((order) => order.productSlot),
            content_name: first.productName, num_items: result.orders.reduce((sum, order) => sum + order.qty, 0), order_id: first.ref,
          },
        });
      });
    }
    return NextResponse.json({ ref: first.ref, refs: result.orders.map((order) => order.ref) });
  } catch (err) {
    if (err instanceof CheckoutError) return NextResponse.json({ error: err.message }, { status: 400 });
    return apiError(err, "Could not place order. Please try again.");
  }
}
