"use server";

import { getDb } from "@/lib/db";
import { getSessionUser, requireGate, requireAdmin } from "@/lib/server/auth";
import { revalidatePath } from "next/cache";

import { logActivity } from "@/features/activity/actions/log-activity";

export async function createRequest(type: "album" | "artist", title: string, artistName: string | null) {
  await requireGate();
  const user = await getSessionUser();
  if (!user) throw new Error("Unauthenticated");

  const db = getDb();
  const result = db.prepare(`
    INSERT INTO requests (user_id, type, title, artist_name)
    VALUES (?, ?, ?, ?)
  `).run(user.id, type, title, artistName);

  await logActivity(
    "requested", 
    `requested ${type}: ${title}${artistName ? ` by ${artistName}` : ""}`,
    "request",
    Number(result.lastInsertRowid)
  );

  revalidatePath("/requests");
}

export async function toggleVote(requestId: number) {
  await requireGate();
  const user = await getSessionUser();
  if (!user) throw new Error("Unauthenticated");

  const db = getDb();
  const existing = db.prepare("SELECT 1 FROM request_votes WHERE request_id = ? AND user_id = ?")
    .get(requestId, user.id);

  if (existing) {
    db.prepare("DELETE FROM request_votes WHERE request_id = ? AND user_id = ?")
      .run(requestId, user.id);
  } else {
    db.prepare("INSERT INTO request_votes (request_id, user_id) VALUES (?, ?)")
      .run(requestId, user.id);
  }

  revalidatePath("/requests");
}

export async function updateRequestStatus(requestId: number, status: "pending" | "manifested" | "rejected") {
  await requireAdmin();
  const db = getDb();
  db.prepare("UPDATE requests SET status = ? WHERE id = ?").run(status, requestId);
  revalidatePath("/requests");
}

export async function deleteRequest(requestId: number) {
  await requireAdmin();
  const db = getDb();
  db.prepare("DELETE FROM requests WHERE id = ?").run(requestId);
  revalidatePath("/requests");
}
