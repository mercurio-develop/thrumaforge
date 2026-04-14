"use server";

import { getDb } from "@/lib/db";
import { getCurrentHero } from "@/lib/server/auth";
import { revalidatePath } from "next/cache";

export async function deleteComment(commentId: number) {
  const user = await getCurrentHero();
  if (!user) throw new Error("Unauthorized");

  const db = getDb();
  
  // Only the author or an admin can delete
  const comment = db.prepare("SELECT user_id, target_type, target_id FROM comments WHERE id = ?").get(commentId) as any;
  if (!comment) return;

  if (comment.user_id !== user.id) {
    throw new Error("You do not have the rights to banish this note");
  }

  db.prepare("DELETE FROM comments WHERE id = ?").run(commentId);

  if (comment.target_type === 'album') revalidatePath(`/albums/${comment.target_id}`);
  else if (comment.target_type === 'playlist') revalidatePath(`/playlists/${comment.target_id}`);
  else revalidatePath('/tavern');
}
