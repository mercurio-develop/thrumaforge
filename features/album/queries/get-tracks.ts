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
       ORDER BY COALESCE(t.disc_no, 1) ASC, t.track_no ASC, t.title ASC`
    )
    .all(albumId) as Track[];
}

export function getTrack(trackId: number): Track | null {
  const db = getDb();
  return (db.prepare("SELECT * FROM tracks WHERE id = ?").get(trackId) as Track | undefined) ?? null;
}
