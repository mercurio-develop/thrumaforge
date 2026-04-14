"use client";

import { RareGenre } from "../queries/get-rare-genres";
import { Gem, Crown, Swords } from "lucide-react";
import { useTranslation } from "@/lib/i18n";

export function RareArtifacts({ genres }: { genres: RareGenre[] }) {
  const { t } = useTranslation();
  if (genres.length === 0) return null;

  const ICONS = [Gem, Crown, Swords];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Gem className="h-3.5 w-3.5 text-pink-500" />
          <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">
            {t('home.loot_title')}
          </span>
        </div>
        <span className="text-[8px] font-black uppercase text-pink-500/50 bg-pink-500/5 px-2 py-0.5 rounded-full border border-pink-500/10">Loot</span>
      </div>

      <div className="flex flex-col gap-2">
        {genres.map((g, i) => {
          const Icon = ICONS[i] || Gem;
          return (
            <div 
              key={g.genre} 
              className="group flex items-center gap-3 p-3 rounded-2xl bg-muted/10 border border-pink-500/5 hover:border-pink-500/20 transition-all duration-300 relative overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-pink-500/0 via-pink-500/5 to-pink-500/0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
              <div className="bg-pink-500/10 p-2 rounded-xl border border-pink-500/20 group-hover:bg-pink-500/20 transition-all">
                <Icon className="h-3.5 w-3.5 text-pink-500" />
              </div>
              <div className="flex flex-col flex-1">
                <span className="text-[11px] font-black uppercase tracking-widest text-foreground group-hover:text-pink-500 transition-colors truncate">
                  {g.genre}
                </span>
                <span className="text-[8px] font-bold uppercase tracking-tighter text-muted-foreground/40 italic">
                  {t('home.loot_found', { count: g.count })}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
