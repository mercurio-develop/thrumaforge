import { NextRequest, NextResponse } from "next/server";

const SESSION_VALUE = "thrumaforge-session-v1";
const SESSION_VERSION = "1";
const COOKIE_NAME = "sv_session";
const USER_COOKIE_NAME = "tf_user";

async function getExpectedToken(): Promise<string> {
  const secret = process.env.APP_SECRET;
  if (!secret) throw new Error("APP_SECRET not set");

  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, enc.encode(`${SESSION_VALUE}:${SESSION_VERSION}`));
  return Array.from(new Uint8Array(signature))
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");
}

async function isValidSession(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  try {
    const expected = await getExpectedToken();
    return token === expected;
  } catch {
    return false;
  }
}

export async function proxy(req: NextRequest) {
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
    pathname.startsWith("/api/cover")
  ) {
    return NextResponse.next();
  }

  // 3. Check for library session (the front gate)
  const token = req.cookies.get(COOKIE_NAME)?.value;

  if (!(await isValidSession(token))) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  // 4. Identity required — redirect to login step 2 if missing
  const identity = req.cookies.get(USER_COOKIE_NAME)?.value;
  if (!identity) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = "?step=identity";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
