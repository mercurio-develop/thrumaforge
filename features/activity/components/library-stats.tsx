"use client";

import { LibraryStats as LibraryStatsType } from "../queries/get-stats";
import { Users, Sparkles, Play, Trophy } from "lucide-react";
import { useTranslation } from "@/lib/i18n";

export function LibraryStats({ stats }: { stats: LibraryStatsType }) {
  const { t } = useTranslation();

  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="bg-muted/10 border border-primary/5 rounded-2xl p-3 flex flex-col gap-1">
        <div className="flex items-center gap-1.5 opacity-40">
          <Users className="h-2.5 w-2.5" />
          <span className="text-[7px] font-black uppercase tracking-widest">{t('home.listeners')}</span>
        </div>
        <span className="text-xl font-black italic tracking-tighter">{stats.totalUsers}</span>
      </div>
      
      <div className="bg-muted/10 border border-primary/5 rounded-2xl p-3 flex flex-col gap-1">
        <div className="flex items-center gap-1.5 opacity-40">
          <Sparkles className="h-2.5 w-2.5" />
          <span className="text-[7px] font-black uppercase tracking-widest">{t('home.wishes')}</span>
        </div>
        <span className="text-xl font-black italic tracking-tighter">{stats.totalRequests}</span>
      </div>

      <div className="bg-muted/10 border border-primary/5 rounded-2xl p-3 flex flex-col gap-1">
        <div className="flex items-center gap-1.5 opacity-40">
          <Play className="h-2.5 w-2.5" />
          <span className="text-[7px] font-black uppercase tracking-widest">{t('home.incantations')}</span>
        </div>
        <span className="text-xl font-black italic tracking-tighter">{stats.totalPlays}</span>
      </div>

      <div className="bg-muted/10 border border-primary/5 rounded-2xl p-3 flex flex-col gap-1">
        <div className="flex items-center gap-1.5 opacity-40 text-amber-500">
          <Trophy className="h-2.5 w-2.5" />
          <span className="text-[7px] font-black uppercase tracking-widest">{t('home.top_seeker')}</span>
        </div>
        <span className="text-[11px] font-black uppercase tracking-tight truncate">
          {stats.topSeeker?.username || "None"}
        </span>
      </div>
    </div>
  );
}
