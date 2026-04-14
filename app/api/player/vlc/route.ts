import { NextRequest, NextResponse } from "next/server";
import { spawn } from "child_process";
import { getDb } from "@/lib/db";
import { isGateCleared, getCurrentHero } from "@/lib/server/auth";
import { logActivity } from "@/features/activity/actions/log-activity";

export async function POST(req: NextRequest) {
  if (!(await isGateCleared())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await getCurrentHero();
  const body = await req.json().catch(() => ({}));
  const trackIds = body.trackIds as number[];

  if (!Array.isArray(trackIds) || trackIds.length === 0) {
    return NextResponse.json({ error: "trackIds array required" }, { status: 400 });
  }

  const db = getDb();
  // Fetch paths for all tracks, preserving order
  const placeholders = trackIds.map(() => "?").join(",");
  const tracks = db
    .prepare(`SELECT file_path FROM tracks WHERE id IN (${placeholders})`)
    .all(trackIds) as { file_path: string }[];

  if (tracks.length === 0) {
    return NextResponse.json({ error: "No tracks found" }, { status: 404 });
  }

  const paths = tracks.map(t => t.file_path);

  // Log the deed if identified
  if (user && paths.length === 1) {
    const track = db.prepare("SELECT title FROM tracks WHERE file_path = ?").get(paths[0]) as { title: string };
    if (track) {
      await logActivity('listened_to', `summoned the local player for "${track.title}"`, 'track');
    }
  }

  // Fire-and-forget — VLC opens on the server machine with all tracks
  const child = spawn("vlc", ["--one-instance", "--playlist-enqueue", ...paths], {
    detached: true,
    stdio: "ignore",
  });
  child.unref();

  return NextResponse.json({ ok: true, count: paths.length });
}
