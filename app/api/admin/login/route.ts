import { NextRequest, NextResponse } from "next/server";
import { checkPassword, createManagerToken, createSessionToken, COOKIE_NAME } from "@/lib/adminAuth";
import { parseAccess } from "@/lib/adminAccess";
import { passwordMatches } from "@/lib/adminPassword";
import { prisma } from "@/lib/prisma";
import { rateLimit, clientIp } from "@/lib/rateLimit";

const tooMany = () => NextResponse.json({ error: "Too many attempts. Please wait a minute and try again." }, { status: 429 });

function signedIn(token: string) {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return res;
}

// Main admin: { password }. Manager: { username, password }.
export async function POST(req: NextRequest) {
  if (!(await rateLimit(`admin-login:${clientIp(req)}`, 8, 60_000))) return tooMany();

  const body = await req.json().catch(() => null);
  const password = typeof body?.password === "string" ? body.password : "";

  if (typeof body?.username === "string") return managerLogin(body.username.trim().toLowerCase(), password);

  let valid: boolean;
  try {
    valid = checkPassword(password);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Admin login is not configured" }, { status: 500 });
  }

  if (!valid) return NextResponse.json({ error: "Incorrect password" }, { status: 401 });
  return signedIn(createSessionToken());
}

async function managerLogin(username: string, password: string) {
  if (username.length > 40 || password.length > 200) {
    return NextResponse.json({ error: "Incorrect username or password" }, { status: 401 });
  }
  // Also limited per username, so one account can't be guessed from many addresses.
  if (!(await rateLimit(`manager-login:${username}`, 10, 60_000))) return tooMany();
  try {
    const manager = await prisma.adminUser.findUnique({ where: { username } });
    if (!(await passwordMatches(password, manager?.passwordHash ?? null)) || !manager) {
      return NextResponse.json({ error: "Incorrect username or password" }, { status: 401 });
    }
    if (!manager.active) {
      return NextResponse.json({ error: "This account is switched off. Ask the main admin." }, { status: 403 });
    }
    await prisma.adminUser.update({ where: { id: manager.id }, data: { lastLoginAt: new Date() } }).catch(() => {});
    return signedIn(createManagerToken({ id: manager.id, version: manager.sessionVersion, access: parseAccess(manager.access) }));
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Manager login is not available right now. Please try again." }, { status: 500 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(COOKIE_NAME);
  return res;
}
