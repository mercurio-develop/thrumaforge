"use server";

import { getDb } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/server/auth";
import { moveAlbumFiles } from "@/lib/file-utils";

export async function updateAlbumAction(
  albumId: number,
  body: { title?: string; name?: string; artist_id?: number }
) {
  try {
    await requireAdmin();
  } catch (err) {
    return { success: false, error: "Unauthorized" };
  }

  const db = getDb();

  try {
    const movingAlbum = db.prepare(`
      SELECT a.id, a.artist_id, a.title, a.is_flac, ar.name as artist_name 
      FROM albums a 
      JOIN artists ar ON a.artist_id = ar.id 
      WHERE a.id = ?
    `).get(albumId) as { id: number; artist_id: number; title: string; is_flac: number; artist_name: string } | undefined;
    
    if (!movingAlbum) return { success: false, error: "Album not found" };

    const oldArtistId = movingAlbum.artist_id;
    const updates: string[] = [];
    const values: unknown[] = [];

    // Determine target state
    const targetTitle = (body.title ?? body.name ?? movingAlbum.title).toString().trim();
    const targetArtistId = body.artist_id !== undefined ? Number(body.artist_id) : movingAlbum.artist_id;

    if (!targetTitle) return { success: false, error: "Title is required" };
    if (isNaN(targetArtistId)) return { success: false, error: "Invalid artist ID" };

    // Get target artist name for the folder move
    let targetArtistName = movingAlbum.artist_name;
    if (targetArtistId !== oldArtistId) {
      const targetArtist = db.prepare("SELECT name FROM artists WHERE id = ?").get(targetArtistId) as { name: string } | undefined;
      if (targetArtist) targetArtistName = targetArtist.name;
    }

    // 1. Check for conflict
    const conflictAlbum = db.prepare("SELECT id, is_flac FROM albums WHERE artist_id = ? AND title = ? AND id != ?")
      .get(targetArtistId, targetTitle, albumId) as { id: number; is_flac: number } | undefined;

    const performUpdate = db.transaction(() => {
      // Physically move files first
      moveAlbumFiles(db, albumId, targetArtistName, targetTitle);

      if (conflictAlbum) {
        // Logic: "the one mp3 needs to be deleted"
        if (movingAlbum.is_flac === 0) {
          // Moving album is MP3, delete it and keep existing
          db.prepare("DELETE FROM albums WHERE id = ?").run(albumId);
          
          // Clean up old artist if empty
          const remaining = db.prepare("SELECT COUNT(*) as count FROM albums WHERE artist_id = ?").get(oldArtistId) as { count: number };
          if (remaining.count === 0) {
            db.prepare("DELETE FROM artists WHERE id = ?").run(oldArtistId);
          }
          return { merged: true, message: "MP3 version merged/deleted" };
        } else if (conflictAlbum.is_flac === 0) {
          // Existing album is MP3, moving is FLAC. Delete existing and move FLAC.
          db.prepare("DELETE FROM albums WHERE id = ?").run(conflictAlbum.id);
        } else {
          // Both are FLAC
          throw new Error("ALREADY_EXISTS_FLAC");
        }
      }

      // Prepare standard update values
      if (body.title !== undefined || body.name !== undefined) {
        updates.push("title = ?");
        values.push(targetTitle);
      }
      if (body.artist_id !== undefined) {
        updates.push("artist_id = ?");
        values.push(targetArtistId);
      }

      if (updates.length > 0) {
        db.prepare(`UPDATE albums SET ${updates.join(", ")} WHERE id = ?`).run(...values, albumId);
      }

      // Clean up old artist if empty
      if (targetArtistId !== oldArtistId) {
        const remaining = db.prepare("SELECT COUNT(*) as count FROM albums WHERE artist_id = ?").get(oldArtistId) as { count: number };
        if (remaining.count === 0) {
          db.prepare("DELETE FROM artists WHERE id = ?").run(oldArtistId);
        }
      }
      return { success: true };
    });

    const result = performUpdate();
    
    // Clear Next.js cache
    revalidatePath("/");
    revalidatePath("/artists/[id]", "page");
    revalidatePath("/albums/[id]", "page");

    return { success: true, ...result };
  } catch (e: any) {
    if (e.message === "ALREADY_EXISTS_FLAC" || e.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return { success: false, error: "A high-quality version of this album already exists for that artist" };
    }
    console.error("Failed to update album:", e);
    return { success: false, error: e.message ?? "Database error occurred" };
  }
}
