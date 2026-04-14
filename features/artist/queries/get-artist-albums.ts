import { getDb } from "@/lib/db";
import type { Album } from "@/lib/types";

export function getArtistAlbums(artistId: number): Album[] {
  const db = getDb();
  return db
    .prepare(
      `SELECT a.*, ar.name AS artist_name
       FROM albums a
       JOIN artists ar ON ar.id = a.artist_id
       WHERE a.artist_id = ?
       ORDER BY a.year DESC, a.title ASC`
    )
    .all(artistId) as Album[];
}
