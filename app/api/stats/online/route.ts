import { getDb } from "@/lib/db";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { COOKIE_NAME } from "@/lib/session";

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  
  if (!token) return NextResponse.json({ count: 0 });

  const db = getDb();
  
  // Use first 16 chars of token as unique user ID for privacy and performance
  const userId = token.substring(0, 16);

  // Update last seen for current user
  db.prepare("INSERT OR REPLACE INTO active_sessions (id, last_seen) VALUES (?, CURRENT_TIMESTAMP)").run(userId);

  // Clean up old sessions (> 2 minutes ago)
  db.prepare("DELETE FROM active_sessions WHERE last_seen < datetime('now', '-2 minutes')").run();

  // Get count
  const { count } = db.prepare("SELECT COUNT(*) as count FROM active_sessions").get() as { count: number };

  return NextResponse.json({ count });
}
