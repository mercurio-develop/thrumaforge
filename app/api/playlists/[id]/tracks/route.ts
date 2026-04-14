import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const playlistId = parseInt(id, 10);
  if (isNaN(playlistId)) {
    return NextResponse.json({ error: "Invalid playlist id" }, { status: 400 });
  }

  const body = await req.json().catch(() => ({}));
  // Accept single trackId or array of trackIds
  const trackIds: number[] = Array.isArray(body.trackIds)
    ? body.trackIds.map(Number).filter((n: number) => !isNaN(n))
    : body.trackId
    ? [parseInt(body.trackId, 10)]
    : [];

  if (trackIds.length === 0) {
    return NextResponse.json({ error: "trackId(s) required" }, { status: 400 });
  }

  const db = getDb();

  // Verify playlist exists
  const playlist = db.prepare("SELECT id FROM playlists WHERE id = ?").get(playlistId);
  if (!playlist) {
    return NextResponse.json({ error: "Playlist not found" }, { status: 404 });
  }

  const { max_pos } = db
    .prepare("SELECT COALESCE(MAX(position), -1) AS max_pos FROM playlist_tracks WHERE playlist_id = ?")
    .get(playlistId) as { max_pos: number };

  const insert = db.prepare(
    "INSERT OR IGNORE INTO playlist_tracks (playlist_id, track_id, position) VALUES (?, ?, ?)"
  );

  const addAll = db.transaction((ids: number[]) => {
    let pos = max_pos + 1;
    let added = 0;
    for (const trackId of ids) {
      const info = insert.run(playlistId, trackId, pos);
      if (info.changes > 0) { added++; pos++; }
    }
    return added;
  });

  const added = addAll(trackIds);
  revalidatePath(`/playlists/${playlistId}`);
  return NextResponse.json({ ok: true, added });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const playlistId = parseInt(id, 10);
  if (isNaN(playlistId)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  const body = await req.json().catch(() => ({}));
  const trackIds: number[] = Array.isArray(body.trackIds)
    ? body.trackIds.map(Number).filter((n: number) => !isNaN(n))
    : body.trackId
    ? [parseInt(body.trackId, 10)]
    : [];

  if (trackIds.length === 0) return NextResponse.json({ error: "trackIds required" }, { status: 400 });

  const db = getDb();
  
  try {
    const removeAll = db.transaction((ids: number[]) => {
      const stmt = db.prepare("DELETE FROM playlist_tracks WHERE playlist_id = ? AND track_id = ?");
      for (const tid of ids) {
        stmt.run(playlistId, tid);
      }
    });

    removeAll(trackIds);
    revalidatePath(`/playlists/${playlistId}`);
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    console.error(e);
    return NextResponse.json({ error: "DB error" }, { status: 500 });
  }
}
