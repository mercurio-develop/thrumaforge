"use server";

import { getDb } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { writeFile } from "fs/promises";
import path from "path";

export async function updateAlbumCover(albumId: number, formData: FormData) {
  const file = formData.get("image") as File;
  if (!file) return { error: "No file provided" };

  const db = getDb();

  // Derive save location from the album's track paths (music lives alongside cover)
  const track = db
    .prepare(`SELECT file_path FROM tracks WHERE album_id = ? LIMIT 1`)
    .get(albumId) as { file_path: string } | undefined;

  const albumInfo = db
    .prepare(`
      SELECT al.title AS album_title, ar.name AS artist_name, l.root_path
      FROM albums al
      JOIN artists ar ON ar.id = al.artist_id
      JOIN libraries l ON l.id = al.library_id
      WHERE al.id = ?
    `)
    .get(albumId) as { album_title: string; artist_name: string; root_path: string } | undefined;

  try {
    const fs = await import("fs/promises");
    const buffer = Buffer.from(await file.arrayBuffer());

    let savePath: string;
    let dbValue: string;

    if (track?.file_path) {
      // Primary: save alongside existing tracks
      const albumDir = path.dirname(track.file_path);
      savePath = path.join(albumDir, "cover.jpg");
      dbValue = savePath;
    } else if (albumInfo) {
      // Fallback: construct from library root / artist / album
      const albumDir = path.join(albumInfo.root_path, albumInfo.artist_name, albumInfo.album_title);
      await fs.mkdir(albumDir, { recursive: true });
      savePath = path.join(albumDir, "cover.jpg");
      dbValue = savePath;
    } else {
      // Last resort: public/covers
      const fileName = `album_${albumId}.jpg`;
      savePath = path.join(process.cwd(), "public", "covers", fileName);
      dbValue = fileName;
      await fs.mkdir(path.dirname(savePath), { recursive: true });
    }

    await writeFile(savePath, buffer);
    db.prepare("UPDATE albums SET cover_path = ? WHERE id = ?").run(dbValue, albumId);

    revalidatePath(`/albums/${albumId}`);
    revalidatePath("/");
    return { success: true };
  } catch (e: any) {
    console.error("Failed to update cover:", e);
    return { error: e.message };
  }
}
