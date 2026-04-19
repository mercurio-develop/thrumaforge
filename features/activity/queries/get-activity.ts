import { getDb } from "@/lib/db";
import type { ActivityItem } from "@/lib/types";

export function getRecentActivity(limit = 20): ActivityItem[] {
  const db = getDb();
  return db
    .prepare(
      `SELECT a.*, u.username, u.character_class
       FROM activity_log a
       JOIN users u ON u.id = a.user_id
       ORDER BY a.created_at DESC
       LIMIT ?`
    )
    .all(limit) as ActivityItem[];
}
