import { getDb, type Playlist } from "@/lib/db";

export function getPlaylists(): Playlist[] {
  const db = getDb();
  return db
    .prepare("SELECT * FROM playlists ORDER BY name")
    .all() as Playlist[];
}
