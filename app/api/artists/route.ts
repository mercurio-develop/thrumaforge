import { getDb } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { getArtists } from "@/features/artist/queries/get-artists";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/server/auth";

export function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const q = sp.get("q") ?? undefined;
  const format = sp.get("format") ?? undefined;
  const startAt = sp.get("startAt") ?? undefined;
  const sort = sp.get("sort") ?? "name_asc";
  const genre = sp.get("genre") ?? undefined;
  const limit = Math.min(parseInt(sp.get("limit") ?? "50", 10), 100);
  const offset = Math.max(parseInt(sp.get("offset") ?? "0", 10), 0);

  try {
    const { artists } = getArtists(q, limit, offset, format, startAt, sort, genre);
    return NextResponse.json(artists);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "DB error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
  } catch (err) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const name = String(body.name ?? "").trim();
  if (!name) return NextResponse.json({ error: "name required" }, { status: 400 });

  const db = getDb();
  try {
    const result = db.prepare("INSERT INTO artists (name) VALUES (?)").run(name);
    const artist = db.prepare("SELECT * FROM artists WHERE id = ?").get(result.lastInsertRowid);

    revalidatePath("/");

    return NextResponse.json(artist, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Artist already exists" }, { status: 409 });
  }
}
