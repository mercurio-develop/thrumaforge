import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getAlbums } from "@/features/album/queries/get-albums";
import { PAGE_SIZE } from "@/lib/constants";

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const q = searchParams.get("q") || undefined;
  const page = parseInt(searchParams.get("page") || "1", 10);
  const offset = (page - 1) * PAGE_SIZE;
  const format = searchParams.get("format") || undefined;

  try {
    const { albums, total } = getAlbums(q, PAGE_SIZE, offset, format);
    return NextResponse.json({ albums, total });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "DB error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const { title, artist_id, year, genre } = body;

  if (!title || !artist_id) {
    return NextResponse.json({ error: "title and artist_id are required" }, { status: 400 });
  }

  const db = getDb();
  
  try {
    // Check if artist exists
    const artist = db.prepare("SELECT id FROM artists WHERE id = ?").get(artist_id);
    if (!artist) {
      return NextResponse.json({ error: "artist not found" }, { status: 404 });
    }

    // Get first library ID
    const library = db.prepare("SELECT id FROM libraries LIMIT 1").get() as { id: number } | undefined;
    if (!library) {
      return NextResponse.json({ error: "no library found" }, { status: 500 });
    }

    const result = db.prepare(
      "INSERT INTO albums (title, artist_id, library_id, year, genre) VALUES (?, ?, ?, ?, ?)"
    ).run(title, artist_id, library.id, year ?? null, genre ?? null);

    return NextResponse.json({ id: result.lastInsertRowid, title, artist_id });
  } catch (e: any) {
    if (e.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return NextResponse.json({ error: "Album already exists for this artist" }, { status: 400 });
    }
    console.error(e);
    return NextResponse.json({ error: "DB error" }, { status: 500 });
  }
}
