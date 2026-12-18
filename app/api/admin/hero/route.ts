import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { apiError } from "@/lib/apiError";
import { guard } from "@/lib/adminSession";

export async function GET(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  try {
    const slides = await prisma.heroSlide.findMany({ orderBy: { sortOrder: "asc" } });
    return NextResponse.json({ slides });
  } catch (err) {
    return apiError(err, "Could not load hero slides");
  }
}

export async function POST(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  try {
    const count = await prisma.heroSlide.count();
    if (count >= 3) {
      return NextResponse.json({ error: "Maximum of 3 hero slides" }, { status: 400 });
    }
    const slide = await prisma.heroSlide.create({ data: { sortOrder: count } });
    revalidateTag("frontend", { expire: 0 });
    return NextResponse.json({ slide });
  } catch (err) {
    return apiError(err, "Could not create hero slide");
  }
}
