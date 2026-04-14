import { getDb } from "@/lib/db";

export interface ActivityItem {
  id: number;
  user_id: number;
  username: string;
  character_class: string | null;
  action: string;
  target_type: string | null;
  target_id: number | null;
  message: string;
  created_at: string;
}

export function getActivity(limit: number = 20): ActivityItem[] {
  const db = getDb();
  return db.prepare(`
    SELECT a.*, u.username, u.character_class
    FROM activity_log a
    JOIN users u ON a.user_id = u.id
    ORDER BY a.created_at DESC
    LIMIT ?
  `).all(limit) as ActivityItem[];
}
