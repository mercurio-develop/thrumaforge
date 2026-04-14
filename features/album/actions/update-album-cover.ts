"use server";

import { getDb } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { writeFile } from "fs/promises";
import path from "path";
import { getTrack } from "../queries/get-tracks";

export async function updateAlbumCover(albumId: number, formData: FormData) {
  const file = formData.get("image") as File;
  if (!file) return { error: "No file provided" };

  const db = getDb();
  
  const ext = path.extname(file.name) || ".jpg";
  const fileName = `album_${albumId}${ext}`;
  const publicPath = path.join(process.cwd(), "public", "covers", fileName);

  try {
    // 1. Ensure directory exists
    const fs = await import("fs/promises");
    await fs.mkdir(path.dirname(publicPath), { recursive: true });

    // 2. Save file to disk
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(publicPath, buffer);

    // 3. Update DB with relative path
    db.prepare("UPDATE albums SET cover_path = ? WHERE id = ?").run(fileName, albumId);
    
    revalidatePath(`/albums/${albumId}`);
    revalidatePath("/");
    return { success: true };
  } catch (e: any) {
    console.error("Failed to update cover:", e);
    return { error: e.message };
  }
}
