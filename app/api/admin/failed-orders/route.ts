import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiError } from "@/lib/apiError";
import { isCheckoutId } from "@/lib/incompleteOrders";
import { guard } from "@/lib/adminSession";

const statuses = ["OPEN", "CONTACTED", "DISMISSED", "CONVERTED"];

export async function GET(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  const seenThrough = new Date().toISOString();
  const params = new URL(req.url).searchParams;
  const status = params.get("status") || "ACTIVE";
  const search = (params.get("q") || "").trim().slice(0, 150);
  const requestedPage = Number(params.get("page") || 1);
  const page = Number.isSafeInteger(requestedPage) ? Math.max(1, requestedPage) : 1;
  if (status !== "ACTIVE" && !statuses.includes(status)) return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  const where = {
    status: status === "ACTIVE" ? { in: ["OPEN", "CONTACTED"] } : status,
    ...(search ? { OR: [{ phone: { contains: search } }, { name: { contains: search, mode: "insensitive" as const } }] } : {}),
  };
  try {
    const [entries, total] = await prisma.$transaction([
      prisma.incompleteOrder.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 50, skip: (page - 1) * 50,
        select: { id: true, phone: true, name: true, addr: true, note: true, source: true, items: true, status: true, internalNote: true, createdAt: true, updatedAt: true } }),
      prisma.incompleteOrder.count({ where }),
    ]);
    return NextResponse.json({ entries, total, seenThrough });
  } catch (err) { return apiError(err, "Could not load incomplete orders"); }
}

export async function PATCH(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  try {
    const body = await req.json();
    if (!isCheckoutId(body.id) || !["OPEN", "CONTACTED", "DISMISSED"].includes(body.status) || typeof body.internalNote !== "string") {
      return NextResponse.json({ error: "Invalid follow-up details" }, { status: 400 });
    }
    const result = await prisma.incompleteOrder.updateMany({
      where: { id: body.id, status: { not: "CONVERTED" } },
      data: { status: body.status, internalNote: body.internalNote.trim().slice(0, 2000) },
    });
    if (!result.count) return NextResponse.json({ error: "This checkout was completed or no longer exists. Refresh the list." }, { status: 409 });
    return NextResponse.json({ ok: true });
  } catch (err) { return apiError(err, "Could not update follow-up details"); }
}
