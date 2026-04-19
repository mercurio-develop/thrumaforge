import { NextRequest, NextResponse } from "next/server";
import { signUserSession, USER_COOKIE_NAME, COOKIE_MAX_AGE } from "@/lib/session";
import { createUser } from "@/features/user/queries/get-user";
import { isGateCleared } from "@/lib/server/auth";

export async function POST(req: NextRequest) {
  if (!(await isGateCleared())) {
    return NextResponse.json({ error: "Gate not cleared" }, { status: 401 });
  }

  const { username, characterClass, race } = await req.json();
  if (!username || !characterClass || !race) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  const user = createUser({ username, characterClass, race, isAnonymous: true });
  const token = signUserSession(user.id);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(USER_COOKIE_NAME, `${user.id}:${token}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: COOKIE_MAX_AGE,
    path: "/",
  });
  return res;
}
