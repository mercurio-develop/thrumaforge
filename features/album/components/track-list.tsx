"use client";

import { useRef, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Play, Monitor, Volume2, X, ListPlus, Music, Shield, Ghost, Swords, Wand2, User } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { FormatBadge } from "./format-badge";
import { AddToPlaylistDialog } from "@/features/playlist/components/add-to-playlist-dialog";
import { usePlayer } from "@/features/player/context/player-context";
import type { Track, Playlist, PlaylistTrack } from "@/lib/types";
import { apiVlcPath } from "@/paths";
import { cn } from "@/lib/utils";
import { useIsDesktop } from "@/lib/hooks/use-is-desktop";

function fmtDuration(sec: number | null | undefined) {
  if (sec === null || sec === undefined || sec === 0) return "—";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

async function launchVlc(trackIds: number[]) {
  const res = await fetch(apiVlcPath(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ trackIds }),
  });
  if (!res.ok) throw new Error("VLC launch failed");
}

function TrackTitle({ title, isActive }: { title: string; isActive: boolean }) {
  const cellRef = useRef<HTMLSpanElement>(null);
  const [overflow, setOverflow] = useState(false);
  const [offset, setOffset] = useState("0px");

  useEffect(() => {
    const el = cellRef.current;
    if (!el) return;
    const id = requestAnimationFrame(() => {
      const overflows = el.scrollWidth > el.clientWidth;
      setOverflow(overflows);
      if (overflows) {
        setOffset(`-${el.scrollWidth - el.clientWidth}px`);
      }
    });
    return () => cancelAnimationFrame(id);
  }, [title]);

  const shouldScroll = isActive && overflow;

  return (
    <span
      ref={cellRef}
      title={title}
      style={shouldScroll ? ({ "--marquee-offset": offset } as React.CSSProperties) : undefined}
      className={cn(
        "text-sm sm:text-base font-bold",
        shouldScroll ? "animate-marquee" : "block truncate"
      )}
    >
      {title}
    </span>
  );
}

const CLASS_ICONS: Record<string, any> = {
  Bard: Music,
  Paladin: Shield,
  Necromancer: Ghost,
  Rogue: Swords,
  Wizard: Wand2,
};

export function TrackList({
  tracks,
  isFlac,
  playlists,
  context,
}: {
  tracks: (Track | PlaylistTrack)[];
  isFlac: boolean;
  playlists: Playlist[];
  context?: { type: "album" | "playlist"; id: number; name: string };
}) {
  const router = useRouter();
  const { playTrack, togglePlay, currentTrack, isPlaying } = usePlayer();
  const isDesktop = useIsDesktop();
  const isProduction = process.env.NODE_ENV === "production";
  const [loading, setLoading] = useState(false);

  async function removeFromPlaylist(trackId: number) {
    if (!context || context.type !== "playlist") return;
    setLoading(true);
    try {
      const res = await fetch(`/api/playlists/${context.id}/tracks`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trackIds: [trackId] }),
      });
      if (res.ok) {
        toast.success("Removed from playlist");
        router.refresh();
      } else {
        toast.error("Failed to remove track");
      }
    } catch {
      toast.error("An error occurred");
    } finally {
      setLoading(false);
    }
  }

  const showVlc = isDesktop && !isProduction;

  return (
    <div className="w-full">
      {showVlc && (
        <div className="flex items-center gap-2 mb-6 px-2 sm:px-0">
          <Button
            size="sm"
            variant="outline"
            onClick={() => launchVlc(tracks.map((t) => t.id))}
            className="gap-2 rounded-full h-9 px-4 text-[10px] font-black uppercase tracking-widest bg-muted/30 border-border/20 shadow-sm transition-all hover:bg-muted/50"
          >
            <Monitor className="h-3.5 w-3.5" />
            Play all in VLC
          </Button>
          <AddToPlaylistDialog
            trackIds={tracks.map((t) => t.id)}
            playlists={playlists}
            label="Add all to playlist"
          />
        </div>
      )}

      <div className="rounded-3xl border border-border/10 overflow-hidden bg-card/30 backdrop-blur-xl shadow-2xl">
        <Table className="table-fixed w-full">
          <TableHeader className="bg-muted/20">
            <TableRow className="hover:bg-transparent border-border/10">
              <TableHead className="w-14 sm:w-16 text-center text-[10px] font-black uppercase tracking-widest opacity-40">#</TableHead>
              <TableHead className="w-auto text-[10px] font-black uppercase tracking-widest opacity-40 px-2 sm:px-4">Title</TableHead>
              <TableHead className="w-20 sm:w-24 text-right pr-6 text-[10px] font-black uppercase tracking-widest opacity-40">Time</TableHead>
              <TableHead className="w-24 pl-4 hidden md:table-cell text-[10px] font-black uppercase tracking-widest opacity-40">Format</TableHead>
              <TableHead className="w-24 text-right pr-6 text-[10px] font-black uppercase tracking-widest opacity-40">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tracks.map((track, i) => {
              const isActive = currentTrack?.id === track.id;
              return (
                <TableRow
                  key={track.id}
                  className={cn(
                    "group select-none cursor-default border-border/5 transition-all duration-300",
                    isActive ? "bg-primary/10" : "hover:bg-primary/5"
                  )}
                  onDoubleClick={() => playTrack(track, tracks, context)}
                >
                  <TableCell
                    className="text-center px-0 w-14 sm:w-16 h-16 sm:h-14"
                    onClick={(e) => { e.stopPropagation(); isActive ? togglePlay() : playTrack(track, tracks, context); }}
                  >
                    <div className="relative flex items-center justify-center w-full h-full cursor-pointer group/play">
                      <span className={cn(
                        "text-muted-foreground text-xs sm:text-sm font-black transition-all",
                        isActive ? "opacity-0" : "group-hover:opacity-0"
                      )}>
                        {(track.track_no ?? i + 1).toString().padStart(2, "0")}
                      </span>
                      <span className={cn(
                        "absolute inset-0 flex items-center justify-center transition-all",
                        isActive
                          ? "opacity-100 text-primary scale-110"
                          : "opacity-0 group-hover:opacity-100 text-foreground"
                      )}>
                        {isActive && isPlaying ? (
                          <Volume2 className="h-4 w-4 animate-pulse" />
                        ) : (
                          <Play className="h-4 w-4 fill-current ml-0.5" />
                        )}
                      </span>
                    </div>
                  </TableCell>

                  <TableCell className="overflow-hidden !whitespace-normal py-4 px-2 sm:px-4">
                    <div className="flex flex-col gap-0.5">
                      <TrackTitle title={track.title} isActive={isActive} />
                      <div className="flex items-center gap-2">
                        <span className="sm:hidden block text-[10px] font-black text-muted-foreground/40 uppercase tracking-widest">
                          {track.format.toUpperCase()}
                        </span>
                        {context?.type === "playlist" && 'added_by_username' in track && track.added_by_username && (
                          <div className="flex items-center gap-1.5 opacity-40 group-hover:opacity-100 transition-opacity">
                            <div className="h-3.5 w-3.5 rounded-sm bg-primary/10 flex items-center justify-center">
                              {(() => {
                                const Icon = (track.added_by_character_class && CLASS_ICONS[track.added_by_character_class as string]) || User;
                                return <Icon className="h-2.5 w-2.5 text-primary" />;
                              })()}
                            </div>
                            <span className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
                              {track.added_by_username}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </TableCell>

                  <TableCell className="text-muted-foreground text-xs sm:text-sm font-bold text-right pr-6 tabular-nums">
                    {fmtDuration(track.duration_sec)}
                  </TableCell>
                  
                  <TableCell className="hidden md:table-cell pl-4">
                    <FormatBadge format={track.format} className="scale-75 origin-left opacity-40 group-hover:opacity-100 transition-opacity" />
                  </TableCell>

                  <TableCell
                    className="text-right pr-6"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className={cn(
                      "flex items-center justify-end gap-1.5 transition-all duration-300",
                      isDesktop ? "opacity-0 group-hover:opacity-100" : "opacity-100"
                    )}>
                      {context?.type === "playlist" ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-9 w-9 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-full"
                          title="Remove"
                          onClick={() => removeFromPlaylist(track.id)}
                          disabled={loading}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      ) : (
                        <AddToPlaylistDialog
                          trackIds={[track.id]}
                          playlists={playlists}
                        />
                      )}
                      {showVlc && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-9 w-9 p-0 text-muted-foreground hover:text-foreground rounded-full"
                          title="Play in VLC"
                          onClick={() => launchVlc([track.id])}
                        >
                          <Monitor className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      
      <p className="text-[10px] font-black uppercase tracking-[0.4em] text-muted-foreground/20 mt-12 text-center select-none">
        Double-click row to initiate playback
      </p>
    </div>
  );
}
