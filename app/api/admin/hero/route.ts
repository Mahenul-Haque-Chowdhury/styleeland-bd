import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { apiError } from "@/lib/apiError";

export async function GET() {
  try {
    const slides = await prisma.heroSlide.findMany({ orderBy: { sortOrder: "asc" } });
    return NextResponse.json({ slides });
  } catch (err) {
    return apiError(err, "Could not load hero slides");
  }
}

export async function POST() {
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
