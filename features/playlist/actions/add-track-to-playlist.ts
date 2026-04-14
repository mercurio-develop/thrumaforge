"use server";

import { getDb } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/features/user/actions/get-current-user";
import { logActivity } from "@/features/activity/actions/log-activity";

export async function addTrackToPlaylist(playlistId: number, trackId: number) {
  const user = await getCurrentUser();
  const db = getDb();
  
  try {
    // Get max position
    const maxPos = db
      .prepare("SELECT MAX(position) as max_pos FROM playlist_tracks WHERE playlist_id = ?")
      .get(playlistId) as { max_pos: number | null };
    
    const nextPos = (maxPos?.max_pos ?? -1) + 1;

    db.prepare(
      "INSERT INTO playlist_tracks (playlist_id, track_id, position, added_by_user_id) VALUES (?, ?, ?, ?)"
    ).run(playlistId, trackId, nextPos, user?.id || null);

    // Log activity
    if (user) {
      const track = db.prepare("SELECT title FROM tracks WHERE id = ?").get(trackId) as { title: string };
      const playlist = db.prepare("SELECT name FROM playlists WHERE id = ?").get(playlistId) as { name: string };
      await logActivity('added_track', `added "${track.title}" to the playlist "${playlist.name}"`, 'playlist', playlistId);
    }
    
    revalidatePath(`/playlists/${playlistId}`);
    return { success: true };
  } catch (e: any) {
    if (e.message.includes("UNIQUE")) {
      return { error: "Already in playlist" };
    }
    return { error: e.message };
  }
}
