"use server";

import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/features/user/actions/get-current-user";
import { BADGE_MAP } from "@/lib/badges";
import { revalidatePath } from "next/cache";
import { albumPath } from "@/paths";

export async function toggleAlbumBadge(
  albumId: number,
  badgeName: string
): Promise<{ added: boolean }> {
  const user = await getCurrentUser();
  if (!user || user.is_anonymous) throw new Error("Must be a Known Hero to tag albums");
  if (!BADGE_MAP[badgeName]) throw new Error("Unknown badge");

  const db = getDb();
  const existing = db
    .prepare("SELECT 1 FROM album_badges WHERE album_id = ? AND badge_name = ?")
    .get(albumId, badgeName);

  if (existing) {
    db.prepare("DELETE FROM album_badges WHERE album_id = ? AND badge_name = ?")
      .run(albumId, badgeName);
    revalidatePath(albumPath(albumId));
    revalidatePath("/");
    return { added: false };
  }

  db.prepare(
    "INSERT INTO album_badges (album_id, badge_name, tagged_by_user_id) VALUES (?, ?, ?)"
  ).run(albumId, badgeName, user.id);
  revalidatePath(albumPath(albumId));
  revalidatePath("/");
  return { added: true };
}
