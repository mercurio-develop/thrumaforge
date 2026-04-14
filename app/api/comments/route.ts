import { NextRequest, NextResponse } from "next/server";
import { getComments } from "@/features/comments/queries/get-comments";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type");
  const id = parseInt(searchParams.get("id") || "");

  if (!type || isNaN(id)) {
    return NextResponse.json({ error: "Missing parameters" }, { status: 400 });
  }

  const comments = getComments(type, id);
  return NextResponse.json(comments);
}
