import { NextRequest, NextResponse } from "next/server";
import { readSessionToken, COOKIE_NAME, type Session } from "@/lib/adminAuth";
import { allowed, firstPage, requirementFor } from "@/lib/adminAccess";

// First gate for the admin panel: a valid signed cookie, and access to this
// page or API. Whether a manager is still active is checked against the
// database by guard() in each API route and by the admin layout.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/api/admin/login" || pathname === "/management/login") {
    return NextResponse.next();
  }

  let session: Session | null = null;
  try {
    session = readSessionToken(request.cookies.get(COOKIE_NAME)?.value);
  } catch {
    // ADMIN_SESSION_SECRET missing: fail closed (treat as unauthenticated)
  }

  const isApi = pathname.startsWith("/api/admin");
  const goTo = (path: string) => NextResponse.redirect(new URL(path, request.url));

  if (!session) {
    return isApi ? NextResponse.json({ error: "Unauthorized" }, { status: 401 }) : goTo("/management/login");
  }

  if (!allowed(session, requirementFor(pathname, request.method))) {
    if (isApi) {
      return NextResponse.json({ error: "You don't have permission to do this. Ask the main admin." }, { status: 403 });
    }
    const listOnly = pathname.startsWith("/management/products/") && allowed(session, requirementFor("/management/products"));
    return goTo(listOnly ? "/management/products" : (firstPage(session) ?? "/management/login"));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/management/:path*", "/api/admin/:path*"],
};
