"use server";

import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/features/user/actions/get-current-user";
import { revalidatePath } from "next/cache";
import { logActivity } from "@/features/activity/actions/log-activity";

export async function createRequest(type: 'album' | 'artist', title: string, artistName: string | null) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  const db = getDb();
  const result = db.prepare(
    "INSERT INTO requests (user_id, type, title, artist_name) VALUES (?, ?, ?, ?)"
  ).run(user.id, type, title, artistName);

  // Automatically vote for your own request
  db.prepare("INSERT INTO request_votes (request_id, user_id) VALUES (?, ?)")
    .run(result.lastInsertRowid, user.id);

  // Log activity
  const message = type === 'album' 
    ? `uttered a wish for the album "${title}"${artistName ? ` by ${artistName}` : ""}`
    : `uttered a wish for the artist "${title}"`;
  
  await logActivity('requested', message, 'request', result.lastInsertRowid as number);

  revalidatePath("/requests");
  return { id: result.lastInsertRowid as number };
}

export async function toggleVote(requestId: number) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  const db = getDb();
  
  const existing = db.prepare(
    "SELECT * FROM request_votes WHERE request_id = ? AND user_id = ?"
  ).get(requestId, user.id);

  if (existing) {
    db.prepare("DELETE FROM request_votes WHERE request_id = ? AND user_id = ?")
      .run(requestId, user.id);
  } else {
    db.prepare("INSERT INTO request_votes (request_id, user_id) VALUES (?, ?)")
      .run(requestId, user.id);
    
    // Log activity
    const request = db.prepare("SELECT title FROM requests WHERE id = ?").get(requestId) as { title: string };
    await logActivity('requested', `joined the whisper for "${request.title}"`, 'request', requestId);
  }

  revalidatePath("/requests");
}
