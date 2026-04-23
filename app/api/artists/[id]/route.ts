import { getDb } from "@/lib/db";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { moveAlbumFiles } from "@/lib/file-utils";
import { requireAdmin } from "@/lib/server/auth";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
  } catch (err) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const artistId = parseInt(id, 10);
  if (isNaN(artistId)) return NextResponse.json({ error: "invalid id" }, { status: 400 });

  const body = await req.json().catch(() => ({}));
  const name = String(body.name ?? "").trim();
  const merge = !!body.merge;

  if (!name) return NextResponse.json({ error: "name required" }, { status: 400 });

  const db = getDb();
  const sourceArtist = db.prepare("SELECT id, name FROM artists WHERE id = ?").get(artistId) as { id: number, name: string } | undefined;
  if (!sourceArtist) return NextResponse.json({ error: "not found" }, { status: 404 });

  if (sourceArtist.name === name) return NextResponse.json({ ok: true });

  // Check if target name already exists
  const targetArtist = db.prepare("SELECT id, name FROM artists WHERE name = ?").get(name) as { id: number, name: string } | undefined;

  if (targetArtist && !merge) {
    return NextResponse.json({ error: "Name already taken" }, { status: 409 });
  }

  const performUpdate = db.transaction(() => {
    const albums = db.prepare("SELECT id, title, is_flac FROM albums WHERE artist_id = ?").all(artistId) as { id: number, title: string, is_flac: number }[];

    if (targetArtist && merge) {
      // MERGE LOGIC
      for (const album of albums) {
        // Check if target artist already has this album
        const conflict = db.prepare("SELECT id, is_flac FROM albums WHERE artist_id = ? AND title = ?")
          .get(targetArtist.id, album.title) as { id: number, is_flac: number } | undefined;

        // Move files first (moveAlbumFiles handles folder logic)
        moveAlbumFiles(db, album.id, name, album.title);

        if (conflict) {
          // Compare quality
          if (album.is_flac === 0) {
            // Source is MP3, delete it and keep target
            db.prepare("DELETE FROM albums WHERE id = ?").run(album.id);
          } else if (conflict.is_flac === 0) {
            // Target is MP3, source is FLAC. Delete target and move source.
            db.prepare("DELETE FROM albums WHERE id = ?").run(conflict.id);
            db.prepare("UPDATE albums SET artist_id = ? WHERE id = ?").run(targetArtist.id, album.id);
          } else {
            // Both are FLAC, keep target (delete source)
            db.prepare("DELETE FROM albums WHERE id = ?").run(album.id);
          }
        } else {
          // No conflict, just reassign
          db.prepare("UPDATE albums SET artist_id = ? WHERE id = ?").run(targetArtist.id, album.id);
        }
      }
      // Delete empty source artist
      db.prepare("DELETE FROM artists WHERE id = ?").run(artistId);
    } else {
      // SIMPLE RENAME LOGIC
      for (const album of albums) {
        moveAlbumFiles(db, album.id, name, album.title);
      }
      db.prepare("UPDATE artists SET name = ? WHERE id = ?").run(name, artistId);
    }
  });

  try {
    performUpdate();
    
    // Clear Next.js cache
    revalidatePath("/");
    revalidatePath("/artists/[id]", "page");
    revalidatePath("/albums/[id]", "page");

    return NextResponse.json({ 
      ok: true, 
      merged: !!targetArtist,
      targetId: targetArtist?.id ?? artistId 
    });
  } catch (e: any) {
    console.error(e);
    return NextResponse.json({ error: "Merge/Rename failed" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
  } catch (err) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const artistId = parseInt(id, 10);
  if (isNaN(artistId)) return NextResponse.json({ error: "invalid id" }, { status: 400 });

  const db = getDb();
  
  try {
    db.prepare("DELETE FROM artists WHERE id = ?").run(artistId);
    
    revalidatePath("/");
    revalidatePath("/artists/[id]", "page");

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    console.error(e);
    return NextResponse.json({ error: "DB error" }, { status: 500 });
  }
}
