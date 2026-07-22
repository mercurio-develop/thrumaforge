"use server";

import { getDb } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { requireGate } from "@/lib/server/auth";

export async function addTrackToPlaylist(playlistId: number, trackId: number) {
  try {
    await requireGate();
  } catch (err) {
    return { error: "Unauthorized" };
  }

  const db = getDb();
  
  try {
    // Get max position
    const maxPos = db
      .prepare("SELECT MAX(position) as max_pos FROM playlist_tracks WHERE playlist_id = ?")
      .get(playlistId) as { max_pos: number | null };
    
    const nextPos = (maxPos?.max_pos ?? -1) + 1;

    db.prepare(
      "INSERT INTO playlist_tracks (playlist_id, track_id, position) VALUES (?, ?, ?)"
    ).run(playlistId, trackId, nextPos);
    
    revalidatePath(`/playlists/${playlistId}`);
    return { success: true };
  } catch (e: any) {
    if (e.message.includes("UNIQUE")) {
      return { error: "Already in playlist" };
    }
    return { error: e.message };
  }
}
