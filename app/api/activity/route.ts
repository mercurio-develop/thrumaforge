import { NextResponse } from "next/server";
import { getRecentActivity } from "@/features/activity/queries/get-activity";
import { isGateCleared, isAdmin } from "@/lib/server/auth";

import { logActivity } from "@/features/activity/actions/log-activity";

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const items = getRecentActivity(20);
  return NextResponse.json(items);
}

export async function POST(req: Request) {
  if (!(await isGateCleared())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const { action, message, targetType, targetId } = await req.json();
    await logActivity(action, message, targetType, targetId);
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: "Failed to log activity" }, { status: 500 });
  }
}
