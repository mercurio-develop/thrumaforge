import { NextRequest, NextResponse } from "next/server";
import { createReadStream } from "fs";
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
    fullPath = path.join(process.cwd(), "public", "covers", fullPath);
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
    const stream = createReadStream(fullPath);
    const webStream = new ReadableStream({
      start(controller) {
        stream.on("data", (chunk) => controller.enqueue(chunk));
        stream.on("end", () => controller.close());
        stream.on("error", (e) => controller.error(e));
      },
      cancel() { stream.destroy(); },
    });

    return new NextResponse(webStream, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch (e) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }
}
