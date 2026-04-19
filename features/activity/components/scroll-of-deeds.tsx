import { getRecentActivity } from "@/features/activity/queries/get-activity";
import type { ActivityItem } from "@/lib/types";

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr + "Z").getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function actionVerb(action: string): string {
  switch (action) {
    case "listened_to": return "listened to";
    case "requested": return "requested";
    default: return action.replace(/_/g, " ");
  }
}

export async function ScrollOfDeeds() {
  const items = getRecentActivity(15);
  if (items.length === 0) return null;

  return (
    <div className="space-y-1">
      {items.map((item) => (
        <div key={item.id} className="flex items-start gap-2 py-1.5 px-3 rounded-xl hover:bg-muted/20 transition-colors group">
          <div className="flex-1 min-w-0">
            <span className="text-[11px] text-muted-foreground">
              <span className="font-bold text-foreground">{item.username}</span>
              {item.character_class && (
                <span className="text-primary/60"> the {item.character_class}</span>
              )}
              {" "}{item.message}
            </span>
          </div>
          <span className="text-[9px] font-black uppercase tracking-wider text-muted-foreground/40 shrink-0 pt-0.5">
            {timeAgo(item.created_at)}
          </span>
        </div>
      ))}
    </div>
  );
}
