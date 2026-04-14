import { getDb } from "@/lib/db";
import type { Album } from "@/lib/types";
import { CLASS_BADGE_AFFINITIES } from "@/lib/badges";

export interface RecommendedAlbum extends Album {
  badge_names: string;
  match_count: number;
}

export function getRecommendedAlbums(characterClass: string, limit = 5): RecommendedAlbum[] {
  const affinities = CLASS_BADGE_AFFINITIES[characterClass];
  if (!affinities?.length) return [];

  const db = getDb();
  const placeholders = affinities.map(() => "?").join(", ");

  return db.prepare(`
    SELECT a.*, ar.name AS artist_name,
           GROUP_CONCAT(ab.badge_name) AS badge_names,
           COUNT(ab.badge_name) AS match_count
    FROM albums a
    JOIN artists ar ON ar.id = a.artist_id
    JOIN album_badges ab ON ab.album_id = a.id
    WHERE ab.badge_name IN (${placeholders})
    GROUP BY a.id
    ORDER BY match_count DESC, a.id DESC
    LIMIT ?
  `).all(...affinities, limit) as RecommendedAlbum[];
}
