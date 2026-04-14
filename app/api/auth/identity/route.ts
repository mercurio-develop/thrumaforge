import { NextRequest, NextResponse } from "next/server";
import { signUserSession, USER_COOKIE_NAME, COOKIE_MAX_AGE } from "@/lib/session";
import { createOrUpdateUser } from "@/features/user/queries/get-user";

export async function POST(req: NextRequest) {
  const { username, characterClass, isAnonymous, race } = await req.json();

  if (!username) {
    return NextResponse.json({ error: "Username is required" }, { status: 400 });
  }

  const user = createOrUpdateUser(username, characterClass, isAnonymous, race);
  const token = signUserSession(user.id);
  
  const res = NextResponse.json({ user });
  
  // Set tf_user cookie with userId:token format
  const cookieValue = `${user.id}:${token}`;
  res.cookies.set(USER_COOKIE_NAME, cookieValue, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: COOKIE_MAX_AGE,
    path: "/",
  });
  
  return res;
}
