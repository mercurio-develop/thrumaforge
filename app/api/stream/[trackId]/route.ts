import { NextRequest, NextResponse } from "next/server";
import { createReadStream, statSync } from "fs";
import { Readable } from "stream";
import path from "path";
import { getTrack } from "@/features/album/queries/get-tracks";

// Improved Node.js stream to Web Stream converter
function nodeToWeb(nodeStream: any) {
  if (typeof (Readable as any).toWeb === "function") {
    return (Readable as any).toWeb(nodeStream);
  }
  return new ReadableStream({
    start(controller) {
      nodeStream.on("data", (chunk: any) => {
        try {
          controller.enqueue(new Uint8Array(chunk));
        } catch (e) {
          // Controller might already be closed
        }
      });
      nodeStream.on("end", () => {
        try {
          controller.close();
        } catch (e) {}
      });
      nodeStream.on("error", (err: any) => {
        console.error("[STREAM] Node stream error:", err);
        try {
          controller.error(err);
        } catch (e) {}
      });
    },
    cancel() {
      nodeStream.destroy();
    },
  });
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ trackId: string }> }
) {
  const { trackId } = await params;
  const id = parseInt(trackId, 10);

  if (isNaN(id)) {
    return NextResponse.json({ error: "Invalid trackId" }, { status: 400 });
  }

  const track = getTrack(id);
  if (!track || !track.root_path) {
    console.error(`[STREAM] Track ${id} not found or missing root info`);
    return NextResponse.json({ error: "Track not found" }, { status: 404 });
  }

  // Path validation: Ensure the track file is within the library root
  const absoluteRoot = path.resolve(track.root_path);
  const absoluteFile = path.resolve(track.file_path);
  
  if (!absoluteFile.startsWith(absoluteRoot)) {
    console.error(`[STREAM] Path traversal attempt blocked: ${track.file_path} for root ${track.root_path}`);
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  let stat;
  try {
    stat = statSync(track.file_path);
  } catch (err) {
    console.error(`[STREAM] File not found on disk: ${track.file_path}`, err);
    return NextResponse.json({ error: "File not found on disk" }, { status: 404 });
  }

  const fileSize = stat.size;
  const rangeHeader = req.headers.get("range");

  const mimeMap: Record<string, string> = {
    mp3: "audio/mpeg",
    aac: "audio/aac",
    m4a: "audio/mp4",
    ogg: "audio/ogg",
    opus: "audio/ogg; codecs=opus",
    wav: "audio/wav",
    flac: "audio/flac",
    alac: "audio/mp4",
  };
  const contentType = mimeMap[track.format.toLowerCase()] ?? "audio/mpeg";

  const commonHeaders = {
    "Accept-Ranges": "bytes",
    "Content-Type": contentType,
    "Access-Control-Allow-Origin": "*",
    "Cache-Control": "no-cache, no-store, must-revalidate",
    "Pragma": "no-cache",
    "Expires": "0",
  };

  if (rangeHeader) {
    const parts = rangeHeader.replace(/bytes=/, "").split("-");
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
    
    // Validate range
    if (start >= fileSize || end >= fileSize || start > end) {
      return new NextResponse(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${fileSize}` },
      });
    }

    const chunksize = end - start + 1;
    console.log(`[STREAM] Range: ${start}-${end}/${fileSize} | Type: ${contentType} | File: ${track.file_path}`);

    const nodeStream = createReadStream(track.file_path, { start, end });
    const webStream = nodeToWeb(nodeStream);
    
    return new NextResponse(webStream, {
      status: 206,
      headers: {
        ...commonHeaders,
        "Content-Range": `bytes ${start}-${end}/${fileSize}`,
        "Content-Length": String(chunksize),
      },
    });
  }

  console.log(`[STREAM] Full: ${fileSize} bytes | Type: ${contentType} | File: ${track.file_path}`);
  const nodeStream = createReadStream(track.file_path);
  const webStream = nodeToWeb(nodeStream);
  
  return new NextResponse(webStream, {
    status: 200,
    headers: {
      ...commonHeaders,
      "Content-Length": String(fileSize),
    },
  });
}
