import { getDb, type PlaylistTrack } from "@/lib/db";

export function getPlaylistTracks(playlistId: number): PlaylistTrack[] {
  const db = getDb();
  return db
    .prepare(
      `SELECT 
         t.*, 
         pt.playlist_id, 
         pt.track_id, 
         pt.position, 
         pt.added_at,
         pt.added_by_user_id,
         u.username as added_by_username,
         u.character_class as added_by_character_class
       FROM tracks t
       JOIN playlist_tracks pt ON pt.track_id = t.id
       LEFT JOIN users u ON pt.added_by_user_id = u.id
       WHERE pt.playlist_id = ?
       ORDER BY pt.position`
    )
    .all(playlistId) as PlaylistTrack[];
}
