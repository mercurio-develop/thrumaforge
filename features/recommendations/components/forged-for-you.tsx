import Link from "next/link";
import { Sparkles } from "lucide-react";
import { BadgePill } from "@/features/badges/components/badge-pill";
import { getRecommendedAlbums } from "../queries/get-recommended-albums";
import { CLASS_FLAVOR } from "@/lib/badges";
import { albumPath } from "@/paths";
import type { User } from "@/lib/types";

interface ForgedForYouProps {
  user: User;
}

export function ForgedForYou({ user }: ForgedForYouProps) {
  if (!user.character_class) return null;

  const albums = getRecommendedAlbums(user.character_class, 5);
  if (albums.length === 0) return null;

  const flavor = CLASS_FLAVOR[user.character_class] ?? "";

  return (
    <div className="bg-muted/10 border border-primary/5 rounded-3xl p-6 backdrop-blur-md">
      <div className="flex items-center gap-2 mb-1">
        <Sparkles className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">
          Forged For You
        </span>
      </div>
      <p className="text-[9px] text-muted-foreground/40 font-medium italic mb-5">
        {flavor} — chosen for the {user.character_class}
      </p>

      <div className="flex flex-col gap-3">
        {albums.map(album => {
          const badgeNames = album.badge_names?.split(",") ?? [];
          return (
            <Link
              key={album.id}
              href={albumPath(album.id)}
              className="group flex flex-col gap-1.5 p-3 rounded-2xl bg-muted/5 border border-primary/5 hover:bg-muted/20 hover:border-primary/10 transition-all"
            >
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="text-[11px] font-black uppercase tracking-tight truncate group-hover:text-primary transition-colors">
                  {album.title}
                </span>
                <span className="text-[9px] text-muted-foreground/60 truncate">
                  {album.artist_name}
                </span>
              </div>
              <div className="flex flex-wrap gap-1">
                {badgeNames.map(name => (
                  <BadgePill key={name} name={name} />
                ))}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
