import { NextRequest, NextResponse } from "next/server";
import { getDb, type Playlist } from "@/lib/db";

export async function GET() {
  const db = getDb();
  const playlists = db
    .prepare("SELECT * FROM playlists ORDER BY name")
    .all() as Playlist[];
  return NextResponse.json(playlists);
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const name = (body.name ?? "").trim();
  if (!name) {
    return NextResponse.json({ error: "Name required" }, { status: 400 });
  }
  const db = getDb();
  try {
    const result = db
      .prepare("INSERT INTO playlists (name) VALUES (?) RETURNING *")
      .get(name) as Playlist;
    return NextResponse.json(result, { status: 201 });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "DB error";
    if (msg.includes("UNIQUE")) {
      return NextResponse.json({ error: "Name already exists" }, { status: 409 });
    }
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
