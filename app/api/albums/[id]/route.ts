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
  const albumId = parseInt(id, 10);
  if (isNaN(albumId)) return NextResponse.json({ error: "invalid id" }, { status: 400 });

  const body = await req.json().catch(() => ({}));
  const db = getDb();

  const movingAlbum = db.prepare(`
    SELECT a.id, a.artist_id, a.title, a.is_flac, ar.name as artist_name 
    FROM albums a 
    JOIN artists ar ON a.artist_id = ar.id 
    WHERE a.id = ?
  `).get(albumId) as { id: number, artist_id: number, title: string, is_flac: number, artist_name: string } | undefined;
  
  if (!movingAlbum) return NextResponse.json({ error: "not found" }, { status: 404 });

  const oldArtistId = movingAlbum.artist_id;
  const updates: string[] = [];
  const values: unknown[] = [];

  // Determine target state
  const targetTitle = (body.title ?? body.name ?? movingAlbum.title).toString().trim();
  const targetArtistId = body.artist_id !== undefined ? parseInt(body.artist_id, 10) : movingAlbum.artist_id;

  if (!targetTitle) return NextResponse.json({ error: "title required" }, { status: 400 });
  if (isNaN(targetArtistId)) return NextResponse.json({ error: "invalid artist_id" }, { status: 400 });

  // Get target artist name for the folder move
  let targetArtistName = movingAlbum.artist_name;
  if (targetArtistId !== oldArtistId) {
    const targetArtist = db.prepare("SELECT name FROM artists WHERE id = ?").get(targetArtistId) as { name: string } | undefined;
    if (targetArtist) targetArtistName = targetArtist.name;
  }

  // 1. Check for conflict
  const conflictAlbum = db.prepare("SELECT id, is_flac FROM albums WHERE artist_id = ? AND title = ? AND id != ?")
    .get(targetArtistId, targetTitle, albumId) as { id: number, is_flac: number } | undefined;

  const performUpdate = db.transaction(() => {
    // Physically move files first
    moveAlbumFiles(db, albumId, targetArtistName, targetTitle);

    if (conflictAlbum) {
      // Logic: "the one mp3 needs to be deleted"
      if (movingAlbum.is_flac === 0) {
        // Moving album is MP3, delete it and keep existing
        db.prepare("DELETE FROM albums WHERE id = ?").run(albumId);
        
        // Clean up old artist if empty
        const remaining = db.prepare("SELECT COUNT(*) as count FROM albums WHERE artist_id = ?").get(oldArtistId) as { count: number };
        if (remaining.count === 0) {
          db.prepare("DELETE FROM artists WHERE id = ?").run(oldArtistId);
        }
        return { merged: true, message: "MP3 version merged/deleted" };
      } else if (conflictAlbum.is_flac === 0) {
        // Existing album is MP3, moving is FLAC. Delete existing and move FLAC.
        db.prepare("DELETE FROM albums WHERE id = ?").run(conflictAlbum.id);
      } else {
        // Both are FLAC
        throw new Error("ALREADY_EXISTS_FLAC");
      }
    }

    // Prepare standard update values
    if (body.title !== undefined || body.name !== undefined) {
      updates.push("title = ?");
      values.push(targetTitle);
    }
    if (body.artist_id !== undefined) {
      updates.push("artist_id = ?");
      values.push(targetArtistId);
    }

    if (updates.length > 0) {
      db.prepare(`UPDATE albums SET ${updates.join(", ")} WHERE id = ?`).run(...values, albumId);
    }

    // Clean up old artist if empty
    if (targetArtistId !== oldArtistId) {
      const remaining = db.prepare("SELECT COUNT(*) as count FROM albums WHERE artist_id = ?").get(oldArtistId) as { count: number };
      if (remaining.count === 0) {
        db.prepare("DELETE FROM artists WHERE id = ?").run(oldArtistId);
      }
    }
    return { ok: true };
  });

  try {
    const result = performUpdate();
    
    // Clear Next.js cache
    revalidatePath("/");
    revalidatePath("/artists/[id]", "page");
    revalidatePath("/albums/[id]", "page");

    return NextResponse.json(result);
  } catch (e: any) {
    if (e.message === "ALREADY_EXISTS_FLAC" || e.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return NextResponse.json({ error: "A high-quality version of this album already exists for that artist" }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: e.message ?? "DB error" }, { status: 500 });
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
  const albumId = parseInt(id, 10);
  if (isNaN(albumId)) return NextResponse.json({ error: "invalid id" }, { status: 400 });

  const db = getDb();
  
  const album = db.prepare("SELECT artist_id FROM albums WHERE id = ?").get(albumId) as { artist_id: number } | undefined;
  if (!album) return NextResponse.json({ error: "not found" }, { status: 404 });

  const artistId = album.artist_id;

  const performDelete = db.transaction(() => {
    db.prepare("DELETE FROM albums WHERE id = ?").run(albumId);

    // Check if artist is now empty
    const remaining = db.prepare("SELECT COUNT(*) as count FROM albums WHERE artist_id = ?").get(artistId) as { count: number };
    if (remaining.count === 0) {
      db.prepare("DELETE FROM artists WHERE id = ?").run(artistId);
    }
  });

  try {
    performDelete();
    
    // Clear Next.js cache
    revalidatePath("/");
    revalidatePath("/artists/[id]", "page");

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    console.error(e);
    return NextResponse.json({ error: "DB error" }, { status: 500 });
  }
}
