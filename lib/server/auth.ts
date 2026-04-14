import { cookies } from "next/headers";
import { COOKIE_NAME, USER_COOKIE_NAME, verifySession, verifyUserSession } from "../session";
import { getUserById } from "@/features/user/queries/get-user";
import { User } from "@/lib/types";

/**
 * Check if the traveler has cleared the Front Gate (shared password).
 */
export async function isGateCleared(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return false;
  return verifySession(token);
}

/**
 * Retrieve the current hero's soul-binding from the archives.
 */
export async function getCurrentHero(): Promise<User | null> {
  const cookieStore = await cookies();
  const identity = cookieStore.get(USER_COOKIE_NAME)?.value;

  if (!identity) return null;

  const [userIdStr, token] = identity.split(":");
  const userId = parseInt(userIdStr);

  if (isNaN(userId) || !token) return null;

  if (!verifyUserSession(userId, token)) return null;

  return getUserById(userId);
}

/**
 * Ensure the traveler is authorized, or vanish them from the chamber.
 */
export async function requireGate() {
  if (!(await isGateCleared())) {
    throw new Error("Unauthorized: The Front Gate is sealed");
  }
}
