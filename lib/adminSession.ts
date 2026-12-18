import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { allowed, requirementFor, type Viewer } from "./adminAccess";
import { COOKIE_NAME, readSessionToken } from "./adminAuth";
import { prisma } from "./prisma";

/**
 * The signed-in admin, or null. Managers are checked against the database so a
 * changed, switched-off or deleted manager loses access straight away.
 */
export async function getViewer(): Promise<Viewer | null> {
  const session = readSessionToken((await cookies()).get(COOKIE_NAME)?.value);
  if (!session || session.role === "owner") return session;
  const manager = await prisma.adminUser.findUnique({
    where: { id: session.id },
    select: { name: true, active: true, sessionVersion: true },
  });
  if (!manager?.active || manager.sessionVersion !== session.version) return null;
  return { role: "manager", id: session.id, name: manager.name, access: session.access };
}

/**
 * First line of every admin API handler. Returns the refusal to send back, or
 * null when the request may go ahead.
 */
export async function guard(req: Request): Promise<NextResponse | null> {
  let viewer: Viewer | null;
  try {
    viewer = await getViewer();
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Could not check your access. Please try again." }, { status: 503 });
  }
  if (!viewer) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  if (!allowed(viewer, requirementFor(new URL(req.url).pathname, req.method))) {
    return NextResponse.json({ error: "You don't have permission to do this. Ask the main admin." }, { status: 403 });
  }
  return null;
}
