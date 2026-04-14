import { getDb } from "@/lib/db";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const playlistId = parseInt(id, 10);
  if (isNaN(playlistId)) return NextResponse.json({ error: "invalid id" }, { status: 400 });

  const db = getDb();
  
  try {
    const performDelete = db.transaction(() => {
      // 1. Delete associations
      db.prepare("DELETE FROM playlist_tracks WHERE playlist_id = ?").run(playlistId);
      // 2. Delete playlist
      db.prepare("DELETE FROM playlists WHERE id = ?").run(playlistId);
    });

    performDelete();
    
    revalidatePath("/playlists");
    revalidatePath(`/playlists/${playlistId}`);

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    console.error(e);
    return NextResponse.json({ error: "DB error" }, { status: 500 });
  }
}
