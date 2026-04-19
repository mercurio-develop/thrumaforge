import { NextRequest, NextResponse } from "next/server";
import { spawn } from "child_process";
import { getDb } from "@/lib/db";

export async function POST(req: NextRequest) {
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

  // Fire-and-forget — VLC opens on the server machine with all tracks
  const child = spawn("vlc", ["--one-instance", "--playlist-enqueue", ...paths], {
    detached: true,
    stdio: "ignore",
  });
  child.unref();

  return NextResponse.json({ ok: true, count: paths.length });
}
