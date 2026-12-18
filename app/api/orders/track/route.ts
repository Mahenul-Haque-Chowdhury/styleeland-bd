import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiError } from "@/lib/apiError";
import { rateLimit, clientIp } from "@/lib/rateLimit";

export async function GET(req: NextRequest) {
  if (!(await rateLimit(`track:${clientIp(req)}`, 20, 60_000))) {
    return NextResponse.json({ error: "Too many requests. Please wait a moment and try again." }, { status: 429 });
  }

  const phone = req.nextUrl.searchParams.get("phone")?.replace(/\D/g, "") ?? "";

  if (phone.length < 11) {
    return NextResponse.json({ error: "Enter a valid phone number" }, { status: 400 });
  }

  try {
    const orders = await prisma.order.findMany({
      where: { phone },
      // A phone number alone is enough to call this, so never return the name,
      // address or internal notes: only what the tracking page shows.
      select: {
        ref: true, productName: true, size: true, color: true, qty: true,
        total: true, status: true, createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ orders });
  } catch (err) {
    return apiError(err, "Could not look up your order. Please try again.");
  }
}
