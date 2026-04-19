import { cookies } from "next/headers";
import { COOKIE_NAME, USER_COOKIE_NAME, verifySession, verifyUserSession } from "@/lib/session";
import { getUserById } from "@/features/user/queries/get-user";
import type { User } from "@/lib/types";

export async function isGateCleared(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  return token ? verifySession(token) : false;
}

export async function getCurrentHero(): Promise<User | null> {
  const store = await cookies();
  const raw = store.get(USER_COOKIE_NAME)?.value;
  if (!raw) return null;
  const [idStr, token] = raw.split(":");
  const userId = parseInt(idStr, 10);
  if (isNaN(userId) || !token) return null;
  if (!verifyUserSession(userId, token)) return null;
  return getUserById(userId);
}

export async function requireGate(): Promise<void> {
  if (!(await isGateCleared())) {
    throw new Error("Gate not cleared");
  }
}
