"use server";

import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/features/user/actions/get-current-user";
import { logActivity } from "@/features/activity/actions/log-activity";
import { revalidatePath } from "next/cache";

export async function addComment(targetType: 'album' | 'playlist' | 'general', targetId: number, content: string) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  const db = getDb();
  db.prepare(
    "INSERT INTO comments (user_id, target_type, target_id, content) VALUES (?, ?, ?, ?)"
  ).run(user.id, targetType, targetId, content);

  // Log activity
  let message = "";
  if (targetType === 'album') {
    const album = db.prepare("SELECT title FROM albums WHERE id = ?").get(targetId) as { title: string };
    message = `left a note on the album "${album.title}"`;
  } else if (targetType === 'playlist') {
    const playlist = db.prepare("SELECT name FROM playlists WHERE id = ?").get(targetId) as { name: string };
    message = `left a note on the playlist "${playlist.name}"`;
  } else {
    message = `etched a story into a table in the Obsidian Tavern`;
  }

  await logActivity('commented', message, targetType, targetId);

  if (targetType === 'album') revalidatePath(`/albums/${targetId}`);
  else if (targetType === 'playlist') revalidatePath(`/playlists/${targetId}`);
  else revalidatePath('/tavern');
}
