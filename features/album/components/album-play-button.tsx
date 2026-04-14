"use client";

import { useState } from "react";
import { Play, Loader2 } from "lucide-react";
import { usePlayer } from "@/features/player/context/player-context";
import type { Album, Track } from "@/lib/types";
import { cn } from "@/lib/utils";

export function AlbumPlayButton({ album, className }: { album: Album; className?: string }) {
  const { playTrack, isTransitioning } = usePlayer();
  const [loading, setLoading] = useState(false);

  async function handlePlay(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();

    if (loading || isTransitioning) return;

    setLoading(true);
    try {
      const res = await fetch(`/api/albums/${album.id}/tracks`);
      if (!res.ok) return;
      const tracks: Track[] = await res.json();
      if (tracks.length === 0) return;

      playTrack(tracks[0], tracks, {
        type: "album",
        id: album.id,
        name: album.title,
      });

    } catch (err) {
      console.error("[UI] Failed to fetch album tracks:", err);
    } finally {
      setTimeout(() => setLoading(false), 50);
    }
  }

  return (
    <button
      onClick={handlePlay}
      className={cn(
        "h-12 w-12 rounded-full bg-primary text-primary-foreground shadow-2xl flex items-center justify-center transition-all hover:scale-110 active:scale-95",
        className
      )}
      title={`Play ${album.title}`}
    >
      {loading ? (
        <Loader2 className="h-5 w-5 animate-spin" />
      ) : (
        <Play className="h-5 w-5 fill-current ml-0.5" />
      )}
    </button>
  );
}
