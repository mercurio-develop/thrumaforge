import { NextRequest, NextResponse } from "next/server";
import { verifyPassword, signSession, signUserSession, COOKIE_NAME, USER_COOKIE_NAME, COOKIE_MAX_AGE } from "@/lib/session";
import { getUserByEmailOrUsername, createOrUpdateUser } from "@/features/user/queries/get-user";
import { verify } from "argon2";

export async function POST(req: NextRequest) {
  const { password, identifier, heroPassword } = await req.json();

  // 1. Path A: Hero Direct Login (Bypasses shared password check)
  if (identifier && heroPassword) {
    const user = getUserByEmailOrUsername(identifier);
    if (!user || !user.password_hash) {
      return NextResponse.json({ error: "Hero not found" }, { status: 401 });
    }

    const valid = await verify(user.password_hash, heroPassword);
    if (!valid) {
      return NextResponse.json({ error: "Invalid incantation" }, { status: 401 });
    }

    const sessionToken = signSession(); // Grant entry to library
    const userToken = signUserSession(user.id); // Grant hero identity
    
    const res = NextResponse.json({ ok: true });
    
    res.cookies.set(COOKIE_NAME, sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: COOKIE_MAX_AGE,
      path: "/",
    });

    res.cookies.set(USER_COOKIE_NAME, `${user.id}:${userToken}`, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: COOKIE_MAX_AGE,
      path: "/",
    });

    return res;
  }

  // 2. Path B: Front Gate (Shared Password)
  if (!verifyPassword(password)) {
    return NextResponse.json({ error: "Invalid gate password" }, { status: 401 });
  }

  const token = signSession();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: COOKIE_MAX_AGE,
    path: "/",
  });

  // Automatically assign a shadow identity if not already present
  const existingIdentity = req.cookies.get(USER_COOKIE_NAME);
  if (!existingIdentity) {
    const anonName = `Shadow-${Math.floor(Math.random() * 1000)}`;
    const shadowUser = createOrUpdateUser(anonName, null, true, null);
    const userToken = signUserSession(shadowUser.id);
    res.cookies.set(USER_COOKIE_NAME, `${shadowUser.id}:${userToken}`, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: COOKIE_MAX_AGE,
      path: "/",
    });
  }

  return res;
}
