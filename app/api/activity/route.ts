import { NextResponse } from "next/server";
import { getRecentActivity } from "@/features/activity/queries/get-activity";
import { isGateCleared } from "@/lib/server/auth";

export async function GET() {
  if (!(await isGateCleared())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const items = getRecentActivity(20);
  return NextResponse.json(items);
}
