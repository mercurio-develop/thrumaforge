import { getDb } from "@/lib/db";
import type { AlbumRequest } from "@/lib/types";

export function getRequests(userId?: string): AlbumRequest[] {
  const db = getDb();
  return db
    .prepare(
      `SELECT r.*,
              u.username,
              COUNT(rv.user_id) as votes,
              EXISTS(SELECT 1 FROM request_votes WHERE request_id = r.id AND user_id = ?) as has_voted
       FROM requests r
       JOIN users u ON u.id = r.user_id
       LEFT JOIN request_votes rv ON rv.request_id = r.id
       WHERE r.status = 'pending'
       GROUP BY r.id
       ORDER BY votes DESC, r.created_at DESC`
    )
    .all(userId ?? null) as any[];
}