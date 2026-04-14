import { NextRequest, NextResponse } from "next/server";
import { getTracks } from "@/features/album/queries/get-tracks";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const albumId = parseInt(id, 10);
  if (isNaN(albumId)) {
    return NextResponse.json({ error: "Invalid album id" }, { status: 400 });
  }
  try {
    const tracks = getTracks(albumId);
    return NextResponse.json(tracks);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "DB error" }, { status: 500 });
  }
}
