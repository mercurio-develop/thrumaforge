"use client";

import Link from "next/link";
import Image from "next/image";
import { Music2 } from "lucide-react";
import type { Album } from "@/lib/types";
import { FormatBadge } from "./format-badge";
import { AlbumPlayButton } from "./album-play-button";
import { albumPath } from "@/paths";
import { cn } from "@/lib/utils";

import { useIsDesktop } from "@/lib/hooks/use-is-desktop";

export function AlbumCard({ album }: { album: Album }) {
  const isDesktop = useIsDesktop();
  const getImgSrc = () => {
    if (!album.cover_path) return null;
    return `/api/cover/${album.id}`;
  };

  const imgSrc = getImgSrc();

  return (
    <Link href={albumPath(album.id)} className="group flex flex-col gap-3">
      <div className="aspect-square w-full rounded-2xl overflow-hidden bg-muted/30 flex items-center justify-center relative border border-primary/5 group-hover:border-primary/20 group-hover:shadow-2xl group-hover:shadow-primary/5 transition-all duration-300">
        {imgSrc ? (
          <Image
            src={imgSrc}
            alt={album.title}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            quality={60}
            className="object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <Music2 className="h-12 w-12 text-muted-foreground opacity-30 group-hover:opacity-50 transition-opacity" />
        )}
        {album.is_flac === 1 && (
          <div className="absolute top-3 right-3 shadow-xl">
            <FormatBadge format="flac" className="rounded-full px-2 py-0.5" />
          </div>
        )}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-300 flex items-center justify-center">
          <AlbumPlayButton album={album} className={cn(
            "transition-all duration-300 shadow-2xl shadow-primary/40",
            isDesktop ? "opacity-0 group-hover:opacity-100 scale-90 group-hover:scale-100" : "opacity-100 scale-90"
          )} />
        </div>
      </div>

      <div className="space-y-1">
        <p className="font-bold truncate text-sm tracking-tight group-hover:text-primary transition-colors">{album.title}</p>
        <div className="flex items-center justify-between gap-2">
          <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] opacity-60 truncate flex-1">
            {album.artist_name}
          </p>
          {album.year && (
            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] opacity-40 shrink-0">
              {album.year}
            </p>
          )}
        </div>
      </div>
    </Link>
  );
}
