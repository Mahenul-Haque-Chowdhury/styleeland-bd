import { prisma } from "@/lib/prisma";
import { orderFilters } from "@/lib/adminOrderQueries";
import { guard } from "@/lib/adminSession";

function csvRow(values: (string | number | null)[]) {
  return values.map((value) => {
    const text = String(value ?? "");
    const safe = /^[=+@\-\t\r]/.test(text) ? `'${text}` : text;
    return `"${safe.replace(/"/g, '""')}"`;
  }).join(",") + "\r\n";
}

export async function GET(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  let where;
  try { where = orderFilters(new URL(req.url).searchParams); }
  catch { return Response.json({ error: "Invalid order status" }, { status: 400 }); }
  const encoder = new TextEncoder();
  let cursor: string | undefined;
  let cancelled = false;
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode("\uFEFF" + csvRow(["Ref", "Customer", "Phone", "Address", "Product", "Size", "Colour", "Qty", "Total", "Delivery Fee", "Status", "Customer Note", "Internal Note", "Placed"])));
    },
    async pull(controller) {
      try {
        const orders = await prisma.order.findMany({ where,
          orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 500,
          ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        });
        if (cancelled) return;
        for (const o of orders) controller.enqueue(encoder.encode(csvRow([o.ref, o.name, o.phone, o.addr, o.productName, o.size, o.color, o.qty, o.total, o.deliveryFee, o.status, o.note, o.internalNote, o.createdAt.toISOString()])));
        if (orders.length < 500) controller.close();
        else cursor = orders[orders.length - 1].id;
      } catch (err) { if (!cancelled) controller.error(err); }
    },
    cancel() { cancelled = true; },
  });
  return new Response(stream, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="orders-${new Date().toISOString().slice(0, 10)}.csv"`, "Cache-Control": "no-store" } });
}
