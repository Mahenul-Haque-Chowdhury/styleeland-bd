import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiError } from "@/lib/apiError";
import { guard } from "@/lib/adminSession";
import { hashPassword } from "@/lib/adminPassword";
import { prismaCode, publicFields, readManagerInput } from "@/lib/adminUsers";

export async function GET(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  try {
    const admins = await prisma.adminUser.findMany({ select: publicFields, orderBy: { createdAt: "asc" } });
    return NextResponse.json({ admins });
  } catch (err) {
    return apiError(err, "Could not load managers");
  }
}

export async function POST(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  const input = readManagerInput(await req.json().catch(() => null), true);
  if ("error" in input) return NextResponse.json({ error: input.error }, { status: 400 });
  const { name, username, password, access } = input.data;
  try {
    const admin = await prisma.adminUser.create({
      data: { name: name!, username: username!, access: access!, passwordHash: await hashPassword(password!) },
      select: publicFields,
    });
    return NextResponse.json({ admin }, { status: 201 });
  } catch (err) {
    if (prismaCode(err) === "P2002") return NextResponse.json({ error: "That username is already taken." }, { status: 409 });
    return apiError(err, "Could not add the manager");
  }
}
