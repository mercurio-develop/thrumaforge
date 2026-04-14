import { getDb, type Track } from "@/lib/db";

export function getTracks(albumId: number): Track[] {
  const db = getDb();
  return db
    .prepare(
      `SELECT t.*, al.title AS album_title, al.year AS album_year, ar.name AS artist_name
       FROM tracks t
       JOIN albums al ON al.id = t.album_id
       JOIN artists ar ON ar.id = al.artist_id
       WHERE t.album_id = ? AND t.title NOT LIKE '._%'
       ORDER BY t.track_no ASC, t.title ASC`
    )
    .all(albumId) as Track[];
}

export function getTrack(trackId: number): (Track & { root_path?: string }) | null {
  const db = getDb();
  return (
    (db.prepare(`
      SELECT t.*, l.root_path, ar.name as artist_name
      FROM tracks t
      JOIN albums al ON t.album_id = al.id
      JOIN libraries l ON al.library_id = l.id
      JOIN artists ar ON al.artist_id = ar.id
      WHERE t.id = ?
    `).get(trackId) as (Track & { root_path?: string }) | undefined) ?? null
  );
}
