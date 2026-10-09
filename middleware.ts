import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NAME, verifySession, getIsAdminFromToken } from "@/lib/session";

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

  // 2. Administrative portals — require admin session
  if (pathname.startsWith("/admin")) {
    const token = req.cookies.get(COOKIE_NAME)?.value;
    if (!token || !(await verifySession(token)) || !getIsAdminFromToken(token)) {
      const url = req.nextUrl.clone();
      url.pathname = "/login";
      return NextResponse.redirect(url);
    }
  }

  // 3. All other portals, playback, and browsing are open for LAN
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
