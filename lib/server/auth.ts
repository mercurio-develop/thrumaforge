import { cookies } from "next/headers";
import { COOKIE_NAME, verifySession } from "@/lib/session";

export async function isGateCleared(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  return token ? verifySession(token) : false;
}

export async function requireGate(): Promise<void> {
  if (!(await isGateCleared())) {
    throw new Error("Gate not cleared");
  }
}