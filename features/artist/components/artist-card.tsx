"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Disc3 } from "lucide-react";
import { artistPath } from "@/paths";
import type { ArtistSummary } from "@/features/artist/queries/get-artists";

export function ArtistCard({ artist }: { artist: ArtistSummary }) {
  const [imgError, setImgError] = useState(false);

  const hasImage = !imgError && (!!artist.thumbnail_path || !!artist.cover_path);

  const getImgSrc = () => {
    if (artist.thumbnail_path) return `/api/artists/${artist.id}/thumbnail`;
    if (artist.cover_path) {
      return `/api/cover/${artist.cover_album_id}`;
    }
    return null;
  };

  const imgSrc = getImgSrc();

  return (
    <Link href={artistPath(artist.id)} className="group flex flex-col gap-3">
      <div className="aspect-square w-full rounded-2xl overflow-hidden bg-muted/30 flex items-center justify-center relative border border-primary/5 group-hover:border-primary/20 group-hover:shadow-2xl group-hover:shadow-primary/5 transition-all duration-300">
        {hasImage && imgSrc ? (
          <Image
            src={imgSrc}
            alt={artist.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            quality={60}
            onError={() => setImgError(true)}
            className="object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <Disc3 className="h-12 w-12 text-muted-foreground opacity-30 group-hover:opacity-50 transition-opacity" />
        )}
      </div>

      <div className="text-center space-y-1">
        <p className="font-bold truncate text-sm tracking-tight group-hover:text-primary transition-colors">{artist.name}</p>
        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] opacity-60">
          {artist.album_count} album{artist.album_count !== 1 ? "s" : ""}
        </p>
      </div>
    </Link>
  );
}
