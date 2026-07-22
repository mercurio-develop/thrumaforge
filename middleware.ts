import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NAME, verifySession } from "@/lib/session";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // 1. Skip all internal Next.js requests and static assets
  if (
    pathname.startsWith("/_next") ||
    pathname.includes("/api/auth") ||
    pathname.startsWith("/favicon.ico") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  // 2. Public portals — no session required
  if (
    pathname.startsWith("/login") ||
    pathname.startsWith("/api/webhooks") ||
    pathname.startsWith("/api/stream") ||
    pathname.startsWith("/api/cover") ||
    (pathname.startsWith("/api/artists") && pathname.endsWith("/thumbnail"))
  ) {
    return NextResponse.next();
  }

  // 3. Check for library session (the front gate)
  const token = req.cookies.get(COOKIE_NAME)?.value;

  if (!token || !(await verifySession(token))) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
