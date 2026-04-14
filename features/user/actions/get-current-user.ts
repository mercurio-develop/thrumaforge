"use server";

import { getCurrentHero } from "@/lib/server/auth";
import { User } from "@/lib/types";

export async function getCurrentUser(): Promise<User | null> {
  return getCurrentHero();
}
