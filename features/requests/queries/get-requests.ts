import { getDb } from "@/lib/db";
import type { AlbumRequest } from "@/lib/types";

export function getRequests(): AlbumRequest[] {
  const db = getDb();
  return db
    .prepare(
      `SELECT r.*,
              u.username,
              u.character_class,
              COUNT(rv.user_id) as votes
       FROM requests r
       JOIN users u ON u.id = r.user_id
       LEFT JOIN request_votes rv ON rv.request_id = r.id
       WHERE r.status = 'pending'
       GROUP BY r.id
       ORDER BY votes DESC, r.created_at DESC`
    )
    .all() as AlbumRequest[];
}