"use client";

import { ActivityItem } from "../queries/get-activity";
import { formatDistanceToNow } from "date-fns";
import { Ghost, Music, Sparkles, Plus, Play, MessageSquare, History, ArrowUpCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n";

const ACTION_ICONS: Record<string, any> = {
  requested: Sparkles,
  listened_to: Play,
  added_track: Plus,
  commented: MessageSquare,
  added_album: Music,
  level_up: ArrowUpCircle,
};

export function ScrollOfDeeds({ activity }: { activity: ActivityItem[] }) {
  const { t } = useTranslation();
  if (activity.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center gap-4 opacity-10 grayscale border border-dashed border-primary/20 rounded-3xl">
        <History className="h-8 w-8" />
        <div className="font-black uppercase tracking-widest text-[10px]">{t('home.scroll_deeds')}...</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {activity.map((item) => {
        const Icon = ACTION_ICONS[item.action] || Ghost;
        const isLevelUp = item.action === 'level_up';
        return (
          <div 
            key={item.id}
            className={cn(
              "group flex items-start gap-4 p-4 rounded-2xl border transition-all duration-300",
              isLevelUp 
                ? "bg-amber-500/10 border-amber-500/20 shadow-lg shadow-amber-500/5" 
                : "bg-muted/10 border-primary/5 hover:bg-muted/20 hover:border-primary/10"
            )}
          >
            <div className={cn(
              "p-2 rounded-xl border transition-all",
              isLevelUp 
                ? "bg-amber-500/20 border-amber-500/40" 
                : "bg-primary/5 border-primary/10 group-hover:bg-primary/10 group-hover:border-primary/20"
            )}>
              <Icon className={cn("h-4 w-4", isLevelUp ? "text-amber-500" : "text-primary/70")} />
            </div>
            
            <div className="flex-1 flex flex-col gap-1">
              <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                <span className={cn(
                  "font-black uppercase text-[11px] tracking-widest",
                  isLevelUp ? "text-amber-500" : "text-primary/90"
                )}>
                  {item.username}
                </span>
                {item.character_class && (
                  <span className="text-[8px] font-bold uppercase tracking-widest text-muted-foreground/40 italic">
                    the {item.character_class}
                  </span>
                )}
                <span className="text-[11px] font-medium text-muted-foreground">
                  {item.message}
                </span>
              </div>
              
              <div className="flex items-center gap-1.5 text-muted-foreground/30">
                <span className="text-[9px] font-black uppercase tracking-tighter">
                  {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
