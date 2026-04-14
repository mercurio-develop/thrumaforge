import { getDb } from "@/lib/db";
import { Comment } from "@/lib/types";

export function getComments(targetType: string, targetId: number): Comment[] {
  const db = getDb();
  return db.prepare(`
    SELECT c.*, u.username, u.character_class
    FROM comments c
    JOIN users u ON c.user_id = u.id
    WHERE c.target_type = ? AND c.target_id = ?
    ORDER BY c.created_at DESC
  `).all(targetType, targetId) as Comment[];
}
