"use server";

import { getDb } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function updatePlaylistCover(playlistId: number, coverPath: string) {
  const db = getDb();
  try {
    db.prepare("UPDATE playlists SET cover_path = ? WHERE id = ?").run(coverPath, playlistId);
    revalidatePath("/playlists");
    revalidatePath(`/playlists/${playlistId}`);
    return { success: true };
  } catch (e: any) {
    return { error: e.message };
  }
}
