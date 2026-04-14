import { getDb, type Album } from "@/lib/db";

export function getAlbum(id: number): Album | null {
  const db = getDb();
  return (
    (db
      .prepare(
        `SELECT a.*, ar.name AS artist_name
         FROM albums a
         JOIN artists ar ON ar.id = a.artist_id
         WHERE a.id = ?`
      )
      .get(id) as Album | undefined) ?? null
  );
}
