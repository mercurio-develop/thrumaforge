"use server";

import { getDb } from "@/lib/db";
import { revalidatePath } from "next/cache";

import { Playlist } from "@/lib/types";

export async function createPlaylist(name: string, coverPath?: string) {
  if (!name.trim()) return { error: "Name required" };

  const db = getDb();
  try {
    const result = db.prepare("INSERT INTO playlists (name, cover_path) VALUES (?, ?)").run(name.trim(), coverPath || null);
    revalidatePath("/playlists");
    
    const newPlaylist = db.prepare("SELECT * FROM playlists WHERE id = ?").get(result.lastInsertRowid) as Playlist;
    return { success: true, playlist: newPlaylist };
  } catch (e: any) {
    if (e.message.includes("UNIQUE")) {
      return { error: "Name exists" };
    }
    return { error: e.message };
  }
}
