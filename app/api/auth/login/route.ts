import { NextRequest, NextResponse } from "next/server";
import { verifyPassword, verifyAdminPassword, signSession, COOKIE_NAME, COOKIE_MAX_AGE } from "@/lib/session";

export async function POST(req: NextRequest) {
  try {
    const { password, username } = await req.json();

    const isUser = verifyPassword(password);
    const isActuallyAdmin = verifyAdminPassword(password);

    if (!isUser && !isActuallyAdmin) {
      return NextResponse.json({ error: "Invalid password" }, { status: 401 });
    }

    const token = await signSession(username || "", isActuallyAdmin);
    const res = NextResponse.json({ ok: true, isAdmin: isActuallyAdmin });
    
    // Set cookie on the response object
    res.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: COOKIE_MAX_AGE,
      path: "/",
    });

    return res;
  } catch (err) {
    console.error("Login route error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
