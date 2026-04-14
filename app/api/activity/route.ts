import { NextRequest, NextResponse } from "next/server";
import { logActivity } from "@/features/activity/actions/log-activity";
import { isGateCleared } from "@/lib/server/auth";

export async function POST(req: NextRequest) {
  if (!(await isGateCleared())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  
  try {
    const { action, message, targetType, targetId } = await req.json();
    await logActivity(action, message, targetType, targetId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: "Failed to log activity" }, { status: 500 });
  }
}
