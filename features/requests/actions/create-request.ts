"use server";

import { getDb } from "@/lib/db";
import { getCurrentHero } from "@/lib/server/auth";
import { logActivity } from "@/features/activity/actions/log-activity";

export async function createRequest(type: "album" | "artist", title: string, artistName: string | null) {
  const user = await getCurrentHero();
  if (!user) throw new Error("Not authenticated");

  const db = getDb();
  const req = db
    .prepare(`INSERT INTO requests (user_id, type, title, artist_name) VALUES (?, ?, ?, ?) RETURNING *`)
    .get(user.id, type, title, artistName) as { id: number };

  db.prepare(`INSERT OR IGNORE INTO request_votes (request_id, user_id) VALUES (?, ?)`).run(req.id, user.id);

  const label = type === "album" ? `"${title}"` : `artist "${title}"`;
  await logActivity("requested", `requested ${label}`, "request", req.id);
}

export async function toggleVote(requestId: number) {
  const user = await getCurrentHero();
  if (!user) throw new Error("Not authenticated");

  const db = getDb();
  const existing = db
    .prepare(`SELECT 1 FROM request_votes WHERE request_id = ? AND user_id = ?`)
    .get(requestId, user.id);

  if (existing) {
    db.prepare(`DELETE FROM request_votes WHERE request_id = ? AND user_id = ?`).run(requestId, user.id);
  } else {
    db.prepare(`INSERT OR IGNORE INTO request_votes (request_id, user_id) VALUES (?, ?)`).run(requestId, user.id);
    await logActivity("voted", `voted for a request`, "request", requestId);
  }
}
