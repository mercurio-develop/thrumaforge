import { getDb } from "@/lib/db";
import type { AlbumBadge } from "@/lib/types";

export function getAlbumBadges(albumId: number): AlbumBadge[] {
  const db = getDb();
  return db.prepare(`
    SELECT ab.*, u.username AS tagged_by_username
    FROM album_badges ab
    LEFT JOIN users u ON u.id = ab.tagged_by_user_id
    WHERE ab.album_id = ?
    ORDER BY ab.tagged_at ASC
  `).all(albumId) as AlbumBadge[];
}
