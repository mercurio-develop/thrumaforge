import { NextRequest, NextResponse } from "next/server";
import { existsSync } from "fs";
import { writeFile, mkdir, unlink, readFile } from "fs/promises";
import { getArtist } from "@/features/artist/queries/get-artist";
import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/server/auth";
import path from "path";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const artistId = parseInt(id, 10);
  if (isNaN(artistId)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  const artist = getArtist(artistId);
  if (!artist?.thumbnail_path) {
    return NextResponse.json({ error: "No thumbnail" }, { status: 404 });
  }

  const ext = path.extname(artist.thumbnail_path).slice(1).toLowerCase();
  const mimeMap: Record<string, string> = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
  };
  const contentType = mimeMap[ext] ?? "image/jpeg";

  try {
    const fileBuffer = await readFile(artist.thumbnail_path);
    return new NextResponse(fileBuffer, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch (e) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }
}

export async function POST(
  req: NextRequest,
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
  const artist = db.prepare("SELECT id, thumbnail_path FROM artists WHERE id = ?").get(artistId) as
    | { id: number; thumbnail_path: string | null }
    | undefined;
  if (!artist) return NextResponse.json({ error: "not found" }, { status: 404 });

  const formData = await req.formData().catch(() => null);
  const file = formData?.get("file") as File | null;
  if (!file?.size) return NextResponse.json({ error: "no file" }, { status: 400 });

  const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase();
  if (!["jpg", "jpeg", "png", "webp"].includes(ext)) {
    return NextResponse.json({ error: "unsupported format — jpg/png/webp only" }, { status: 415 });
  }

  // Derive artist folder from a track path, fallback to library root, then public/
  const trackRow = db
    .prepare(`
      SELECT t.file_path, l.root_path, ar.name AS artist_name
      FROM tracks t
      JOIN albums al ON al.id = t.album_id
      JOIN artists ar ON ar.id = al.artist_id
      JOIN libraries l ON l.id = al.library_id
      WHERE ar.id = ?
      LIMIT 1
    `)
    .get(artistId) as { file_path: string; root_path: string; artist_name: string } | undefined;

  let dir: string;
  if (trackRow) {
    // Go up two levels: track → album dir → artist dir
    dir = path.dirname(path.dirname(trackRow.file_path));
  } else {
    dir = path.join(process.cwd(), "public", "images", "artists");
  }
  await mkdir(dir, { recursive: true });

  // Remove old thumbnail if it exists and extension changed
  if (artist.thumbnail_path && existsSync(artist.thumbnail_path)) {
    const oldExt = path.extname(artist.thumbnail_path).slice(1).toLowerCase();
    if (oldExt !== ext) await unlink(artist.thumbnail_path).catch(() => {});
  }

  const absPath = path.join(dir, `artists.jpeg`);
  await writeFile(absPath, Buffer.from(await file.arrayBuffer()));

  db.prepare("UPDATE artists SET thumbnail_path = ? WHERE id = ?").run(absPath, artistId);

  return NextResponse.json({ ok: true });
}
