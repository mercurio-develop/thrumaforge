"use client";

import { useState, useTransition, useRef, useEffect } from "react";
import { Plus } from "lucide-react";
import { BadgePill } from "./badge-pill";
import { toggleAlbumBadge } from "../actions/toggle-album-badge";
import { BADGES_BY_CLASS } from "@/lib/badges";
import type { AlbumBadge } from "@/lib/types";
import type { User } from "@/lib/types";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const CLASS_ORDER = ["Bard", "Paladin", "Necromancer", "Rogue", "Wizard"];

interface AlbumBadgesProps {
  albumId: number;
  initialBadges: AlbumBadge[];
  currentUser: User | null;
}

export function AlbumBadges({ albumId, initialBadges, currentUser }: AlbumBadgesProps) {
  const [badges, setBadges] = useState(initialBadges);
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const ref = useRef<HTMLDivElement>(null);

  const canEdit = !!currentUser && !currentUser.is_anonymous;
  const badgeNames = new Set(badges.map(b => b.badge_name));

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  function handleToggle(badgeName: string) {
    startTransition(async () => {
      try {
        const { added } = await toggleAlbumBadge(albumId, badgeName);
        setBadges(prev =>
          added
            ? [...prev, { album_id: albumId, badge_name: badgeName, tagged_by_user_id: currentUser!.id, tagged_at: new Date().toISOString() }]
            : prev.filter(b => b.badge_name !== badgeName)
        );
        toast.success(added ? `Branded as "${badgeName}"` : `"${badgeName}" removed`);
      } catch (e: any) {
        toast.error(e.message ?? "Failed");
      }
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5" ref={ref}>
      {badges.map(b => (
        <BadgePill
          key={b.badge_name}
          name={b.badge_name}
          onRemove={canEdit ? () => handleToggle(b.badge_name) : undefined}
        />
      ))}

      {canEdit && (
        <div className="relative">
          <button
            onClick={() => setOpen(v => !v)}
            disabled={pending}
            className={cn(
              "inline-flex items-center gap-0.5 rounded-full border border-dashed border-primary/20 px-2 py-0.5",
              "text-[9px] font-black uppercase tracking-[0.1em] text-muted-foreground/50",
              "hover:border-primary/40 hover:text-muted-foreground transition-all",
              pending && "opacity-40 cursor-not-allowed"
            )}
          >
            <Plus className="h-2.5 w-2.5" />
            Brand
          </button>

          {open && (
            <div className="absolute left-0 top-full mt-2 z-50 w-56 rounded-2xl border border-primary/10 bg-background shadow-xl p-3 flex flex-col gap-3">
              {CLASS_ORDER.map(cls => (
                <div key={cls}>
                  <div className="text-[8px] font-black uppercase tracking-widest text-muted-foreground/40 mb-1.5">
                    {cls}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {BADGES_BY_CLASS[cls]?.map(badge => (
                      <button
                        key={badge.name}
                        onClick={() => handleToggle(badge.name)}
                        title={badge.description}
                        className={cn(
                          "inline-flex items-center rounded-full border px-2 py-0.5 text-[9px] font-black uppercase tracking-[0.1em] transition-all",
                          badge.tailwind,
                          badgeNames.has(badge.name) ? "opacity-100 ring-1 ring-current" : "opacity-50 hover:opacity-100"
                        )}
                      >
                        {badge.name}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {badges.length === 0 && !canEdit && (
        <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/20 italic">
          No brands yet
        </span>
      )}
    </div>
  );
}
