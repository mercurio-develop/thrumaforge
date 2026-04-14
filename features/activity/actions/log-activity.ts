"use server";

import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/features/user/actions/get-current-user";
import { addXpToUser } from "@/features/user/queries/get-user";

const XP_REWARDS: Record<string, number> = {
  'listened_to': 10,
  'requested': 50,
  'added_track': 20,
  'commented': 30,
};

export async function logActivity(action: string, message: string, targetType?: string, targetId?: number) {
  const user = await getCurrentUser();
  if (!user) return;

  const db = getDb();
  db.prepare(
    "INSERT INTO activity_log (user_id, action, target_type, target_id, message) VALUES (?, ?, ?, ?, ?)"
  ).run(user.id, action, targetType, targetId, message);

  // Grant XP
  const xpAmount = XP_REWARDS[action] || 5;
  const { levelUp, newLevel } = addXpToUser(user.id, xpAmount);

  if (levelUp) {
    db.prepare(
      "INSERT INTO activity_log (user_id, action, message) VALUES (?, ?, ?)"
    ).run(user.id, 'level_up', `ascended to Level ${newLevel}!`);
  }
}
