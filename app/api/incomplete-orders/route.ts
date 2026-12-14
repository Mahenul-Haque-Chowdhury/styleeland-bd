import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { clientIp, rateLimit } from "@/lib/rateLimit";
import { parseCheckoutDraft } from "@/lib/incompleteOrders";
import { apiError } from "@/lib/apiError";

export async function POST(req: Request) {
  // This endpoint never returns stored customer data to a storefront visitor.
  if (Number(req.headers.get("content-length")) > 16000) return NextResponse.json({ error: "Request too large" }, { status: 413 });
  let body: unknown;
  try {
    const raw = await req.text();
    if (raw.length > 16000) return NextResponse.json({ error: "Request too large" }, { status: 413 });
    body = JSON.parse(raw);
  } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const draft = parseCheckoutDraft(body);
  if (!draft) return NextResponse.json({ error: "Enter a valid 11-digit phone number and product" }, { status: 400 });
  if (!(await rateLimit(`draft:${clientIp(req)}`, 60, 60_000))) return NextResponse.json({ error: "Please wait" }, { status: 429 });
  try {
    const { id, ...data } = draft;
    await prisma.incompleteOrder.createMany({ data: [{ id, ...data }], skipDuplicates: true });
    // Newer snapshots win even if network requests arrive out of order.
    // Completion is terminal: delayed requests can never reopen it.
    await prisma.incompleteOrder.updateMany({
      where: { id, revision: { lt: data.revision }, status: { in: ["OPEN", "CONTACTED"] } },
      data,
    });
    return NextResponse.json({ saved: true });
  } catch (err) { return apiError(err, "Could not save checkout details"); }
}
