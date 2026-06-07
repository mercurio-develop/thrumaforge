"use server";

import { getDb } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { requireGate } from "@/lib/server/auth";

export async function deletePlaylistAction(playlistId: number) {
  try {
    await requireGate();
  } catch (err) {
    return { error: "Unauthorized" };
  }

  const db = getDb();
  try {
    const performDelete = db.transaction(() => {
      // 1. Delete associations
      db.prepare("DELETE FROM playlist_tracks WHERE playlist_id = ?").run(playlistId);
      // 2. Delete playlist
      db.prepare("DELETE FROM playlists WHERE id = ?").run(playlistId);
    });

    performDelete();
    
    revalidatePath("/playlists");
    revalidatePath(`/playlists/${playlistId}`);

    return { success: true };
  } catch (e: any) {
    console.error("Failed to delete playlist:", e);
    return { error: e.message ?? "Database error occurred" };
  }
}
