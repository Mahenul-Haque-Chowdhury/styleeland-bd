import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { apiError } from "@/lib/apiError";

export async function GET() {
  try {
    const groups = await prisma.group.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
    return NextResponse.json({ groups });
  } catch (err) {
    return apiError(err, "Could not load groups");
  }
}

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { name } = body;
  if (typeof name !== "string" || !name.trim()) {
    return NextResponse.json({ error: "Group name is required" }, { status: 400 });
  }

  try {
    const group = await prisma.group.create({ data: { name: name.trim() } });
    revalidateTag("products", { expire: 0 });
    return NextResponse.json({ group });
  } catch (err) {
    return apiError(err, "Could not create group, it may already exist");
  }
}
