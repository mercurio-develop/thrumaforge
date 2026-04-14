"use client";

import { useState } from "react";
import { Achievement } from "../queries/get-achievements";
import { Trophy, Medal, Star, Shield, Music, User, Flame, ChevronRight, ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n";
import { DungeonCard } from "@/components/dungeon-card";

const CLASS_ICONS: Record<string, any> = {
  Bard: Music,
  Paladin: Shield,
  Necromancer: Star,
  Rogue: Medal,
  Wizard: Trophy,
  Warrior: Flame,
};

export function LibraryAchievements({ achievements }: { achievements: Achievement[] }) {
  const { t } = useTranslation();
  const [index, setIndex] = useState(0);

  if (achievements.length === 0) return null;

  const current = achievements[index];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Trophy className="h-3.5 w-3.5 text-amber-500" />
          <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">
            {t('home.feats_title')}
          </span>
        </div>
        
        {achievements.length > 1 && (
          <div className="flex items-center gap-1">
            <button 
              onClick={() => setIndex(prev => (prev - 1 + achievements.length) % achievements.length)}
              className="p-1 rounded-md hover:bg-white/5 transition-colors"
            >
              <ChevronLeft className="h-3 w-3 text-muted-foreground" />
            </button>
            <span className="text-[8px] font-mono text-muted-foreground/40">{index + 1}/{achievements.length}</span>
            <button 
              onClick={() => setIndex(prev => (prev + 1) % achievements.length)}
              className="p-1 rounded-md hover:bg-white/5 transition-colors"
            >
              <ChevronRight className="h-3 w-3 text-muted-foreground" />
            </button>
          </div>
        )}
      </div>

      <div className="relative overflow-hidden min-h-[140px]">
        {achievements.map((feat, i) => (
          <div 
            key={feat.id} 
            className={cn(
              "absolute inset-0 transition-all duration-700 ease-in-out flex flex-col gap-3",
              i === index ? "opacity-100 translate-x-0 scale-100" : "opacity-0 translate-x-12 scale-95 pointer-events-none"
            )}
          >
            <div className="flex items-center justify-between">
              <h4 className="text-[11px] font-black uppercase tracking-widest text-amber-500">
                {feat.title}
              </h4>
              <span className="text-[7px] font-black bg-amber-500/10 text-amber-600 px-1.5 py-0.5 rounded-full border border-amber-500/20">
                FEAT
              </span>
            </div>
            
            <p className="text-[10px] text-muted-foreground leading-relaxed font-medium italic line-clamp-3">
              "{feat.description}"
            </p>

            <div className="mt-auto pt-3 border-t border-amber-500/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-5 w-5 rounded-lg bg-amber-500/10 flex items-center justify-center border border-amber-500/20 shadow-inner">
                  {(() => {
                    const Icon = (feat.heroClass && CLASS_ICONS[feat.heroClass]) || User;
                    return <Icon className="h-3 w-3 text-amber-600" />;
                  })()}
                </div>
                <span className="text-[9px] font-black uppercase tracking-widest text-foreground truncate max-w-[80px]">
                  {feat.hero}
                </span>
              </div>
              <span className="text-[9px] font-bold text-muted-foreground/60 uppercase shrink-0">
                {feat.value}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
