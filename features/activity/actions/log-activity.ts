"use server";

import { getDb } from "@/lib/db";
import { getSessionUser } from "@/lib/server/auth";

export async function logActivity(
  action: string,
  message: string,
  targetType?: string,
  targetId?: number
) {
  try {
    const user = await getSessionUser();
    if (!user) return;

    const db = getDb();
    
    // Use a transaction to ensure both operations succeed or fail together
    db.transaction(() => {
      db.prepare(`
        INSERT INTO activity_log (user_id, action, message, target_type, target_id)
        VALUES (?, ?, ?, ?, ?)
      `).run(user.id, action, message, targetType ?? null, targetId ?? null);

      if (action === "listened_to" && targetType === "track" && targetId) {
        db.prepare(`
          UPDATE artists 
          SET play_count = play_count + 1 
          WHERE id = (
            SELECT al.artist_id 
            FROM tracks t 
            JOIN albums al ON al.id = t.album_id 
            WHERE t.id = ?
          )
        `).run(targetId);
      }
    })();
  } catch (err) {
    console.error("Failed to log activity:", err);
  }
}
