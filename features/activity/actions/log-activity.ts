"use server";

import { getDb } from "@/lib/db";
import { getCurrentHero } from "@/lib/server/auth";

export async function logActivity(
  action: string,
  message: string,
  targetType?: string,
  targetId?: number
) {
  const user = await getCurrentHero();
  if (!user) return;

  const db = getDb();
  db.prepare(
    `INSERT INTO activity_log (user_id, action, target_type, target_id, message)
     VALUES (?, ?, ?, ?, ?)`
  ).run(user.id, action, targetType ?? null, targetId ?? null, message);
}
