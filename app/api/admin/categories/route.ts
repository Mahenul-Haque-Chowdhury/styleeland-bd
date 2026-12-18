import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { apiError } from "@/lib/apiError";
import { guard } from "@/lib/adminSession";

export async function GET(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  try {
    const categories = await prisma.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
    return NextResponse.json({ categories });
  } catch (err) {
    return apiError(err, "Could not load categories");
  }
}

export async function POST(req: NextRequest) {
  const denied = await guard(req);
  if (denied) return denied;
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { name, parent } = body;
  if (typeof name !== "string" || !name.trim()) {
    return NextResponse.json({ error: "Category name is required" }, { status: 400 });
  }

  // parent = name of a top-level department, or empty/null for a new department.
  let parentName: string | null = null;
  if (typeof parent === "string" && parent.trim()) {
    const dept = await prisma.category.findUnique({ where: { name: parent.trim() } });
    if (!dept || dept.parent) {
      return NextResponse.json({ error: "Choose a department that exists" }, { status: 400 });
    }
    parentName = dept.name;
  }

  try {
    const category = await prisma.category.create({ data: { name: name.trim(), parent: parentName } });
    revalidateTag("products", { expire: 0 });
    return NextResponse.json({ category });
  } catch (err) {
    return apiError(err, "Could not create category, it may already exist");
  }
}
