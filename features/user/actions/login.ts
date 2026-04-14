"use server";

import { verify } from "argon2";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db";
import { getUserByEmailOrUsername } from "../queries/get-user";
import { signUserSession, USER_COOKIE_NAME, COOKIE_MAX_AGE } from "@/lib/session";
import type { User } from "@/lib/types";

export async function loginHero(identifier: string, password: string): Promise<User> {
  const user = getUserByEmailOrUsername(identifier);
  if (!user || !user.password_hash) {
    throw new Error("Hero not found in the registry");
  }

  const valid = await verify(user.password_hash, password);
  if (!valid) {
    throw new Error("Invalid incantation (password)");
  }

  const token = signUserSession(user.id);
  const cookieStore = await cookies();
  cookieStore.set(USER_COOKIE_NAME, `${user.id}:${token}`, {
    httpOnly: true,
    maxAge: COOKIE_MAX_AGE,
    path: "/",
    sameSite: "lax",
  });

  return user;
}
