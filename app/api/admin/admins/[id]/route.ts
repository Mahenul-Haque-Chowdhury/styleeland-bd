import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiError } from "@/lib/apiError";
import { guard } from "@/lib/adminSession";
import { hashPassword } from "@/lib/adminPassword";
import { prismaCode, publicFields, readManagerInput } from "@/lib/adminUsers";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Context) {
  const denied = await guard(req);
  if (denied) return denied;
  const { id } = await params;
  const input = readManagerInput(await req.json().catch(() => null), false);
  if ("error" in input) return NextResponse.json({ error: input.error }, { status: 400 });
  const { password, ...fields } = input.data;
  // A new password, status or access signs the manager out everywhere.
  const signOut = password !== undefined || fields.access !== undefined || fields.active !== undefined;
  try {
    const admin = await prisma.adminUser.update({
      where: { id },
      data: {
        ...fields,
        ...(password !== undefined && { passwordHash: await hashPassword(password) }),
        ...(signOut && { sessionVersion: { increment: 1 } }),
      },
      select: publicFields,
    });
    return NextResponse.json({ admin });
  } catch (err) {
    if (prismaCode(err) === "P2002") return NextResponse.json({ error: "That username is already taken." }, { status: 409 });
    if (prismaCode(err) === "P2025") return NextResponse.json({ error: "This manager no longer exists." }, { status: 404 });
    return apiError(err, "Could not save the manager");
  }
}

export async function DELETE(req: Request, { params }: Context) {
  const denied = await guard(req);
  if (denied) return denied;
  const { id } = await params;
  try {
    await prisma.adminUser.deleteMany({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiError(err, "Could not delete the manager");
  }
}
