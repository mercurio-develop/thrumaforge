import { NextRequest, NextResponse } from "next/server";
import { createReadStream } from "fs";
import { readFile } from "fs/promises";
import { getAlbum } from "@/features/album/queries/get-album";
import path from "path";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const albumId = parseInt(id, 10);
  if (isNaN(albumId)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  const album = getAlbum(albumId);
  if (!album?.cover_path) {
    return NextResponse.json({ error: "No cover" }, { status: 404 });
  }

  // Handle both absolute paths (legacy) and relative paths (new)
  let fullPath = album.cover_path;
  if (!path.isAbsolute(fullPath)) {
    fullPath = path.join(/*turbopackIgnore: true*/ process.cwd(), "public", "covers", fullPath);
  }

  if (!createReadStream) return NextResponse.json({ error: "FS error" }, { status: 500 });

  const ext = path.extname(fullPath).slice(1).toLowerCase();
  const mimeMap: Record<string, string> = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
  };
  const contentType = mimeMap[ext] ?? "image/jpeg";

  try {
    const fileBuffer = await readFile(fullPath);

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
