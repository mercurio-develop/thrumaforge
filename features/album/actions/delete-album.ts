"use server";

import { getDb } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/server/auth";

export async function deleteAlbumAction(albumId: number) {
  try {
    await requireAdmin();
  } catch (err) {
    return { success: false, error: "Unauthorized" };
  }

  const db = getDb();
  
  const album = db.prepare("SELECT artist_id FROM albums WHERE id = ?").get(albumId) as { artist_id: number } | undefined;
  if (!album) return { success: false, error: "Album not found" };

  const artistId = album.artist_id;

  const performDelete = db.transaction(() => {
    db.prepare("DELETE FROM albums WHERE id = ?").run(albumId);

    // Check if artist is now empty
    const remaining = db.prepare("SELECT COUNT(*) as count FROM albums WHERE artist_id = ?").get(artistId) as { count: number };
    if (remaining.count === 0) {
      db.prepare("DELETE FROM artists WHERE id = ?").run(artistId);
    }
  });

  try {
    performDelete();
    
    // Clear Next.js cache
    revalidatePath("/");
    revalidatePath("/artists/[id]", "page");

    return { success: true };
  } catch (e: any) {
    console.error("Failed to delete album:", e);
    return { success: false, error: e.message ?? "Database error occurred" };
  }
}
