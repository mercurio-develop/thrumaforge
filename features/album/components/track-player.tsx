"use client";

import { useRef, useLayoutEffect, useState, useEffect } from "react";
import Image from "next/image";
import {
  Play, Pause, SkipBack, SkipForward, Music2, ExternalLink,
  Repeat, Volume2, Volume1, VolumeX, ChevronDown, ChevronUp,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FormatBadge } from "./format-badge";
import { usePlayer } from "@/features/player/context/player-context";
import { albumPath } from "@/paths";
import { cn } from "@/lib/utils";

function fmtTime(sec: number) {
  if (isNaN(sec) || !isFinite(sec) || sec <= 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function TrackPlayer() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  const {
    currentTrack, isPlaying, togglePlay, nextTrack, prevTrack,
    currentIndex, queue, progress, duration, seek, context,
    isTransitioning, isLooping, toggleLoop, volume, setVolume,
  } = usePlayer();

  const [localProgress, setLocalProgress] = useState<number | null>(null);
  const [localVolume, setLocalVolume] = useState<number | null>(null);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const mobileRangeRef = useRef<HTMLInputElement>(null);
  const desktopRangeRef = useRef<HTMLInputElement>(null);
  const volumeRangeRef = useRef<HTMLInputElement>(null);

  const displayVolume = localVolume !== null ? localVolume : volume;

  const displayProgress = localProgress !== null ? localProgress : progress;

  useLayoutEffect(() => {
    if (localProgress === null) {
      if (mobileRangeRef.current) mobileRangeRef.current.value = String(progress);
      if (desktopRangeRef.current) desktopRangeRef.current.value = String(progress);
    }
  }, [progress, localProgress, duration]);

  useLayoutEffect(() => {
    if (localVolume === null && volumeRangeRef.current) {
      volumeRangeRef.current.value = String(volume);
    }
  }, [volume, localVolume]);

  useEffect(() => {
    setLocalProgress(null);
  }, [currentTrack?.id]);

  if (!mounted || !currentTrack) return null;

  const contextHref = context
    ? (context.type === "album" ? albumPath(context.id) : `/playlists/${context.id}`)
    : albumPath(currentTrack.album_id);
  const contextLabel = context ? context.name : "View Album";

  const isFirst = currentIndex === 0;
  const isLast = currentIndex === queue.length - 1;

  if (isCollapsed) {
    return (
      <div className="fixed bottom-0 left-0 right-0 z-[100] bg-black/95 backdrop-blur-3xl border-t border-primary/10 px-4 py-2 animate-in slide-in-from-bottom duration-300">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="h-8 w-8 rounded-lg bg-zinc-900 flex items-center justify-center shrink-0 border border-primary/10 relative overflow-hidden">
              <Music2 className="h-4 w-4 text-primary opacity-50 absolute" />
              {currentTrack.album_id && (
                <Image 
                  src={`/api/cover/${currentTrack.album_id}`} 
                  alt="" 
                  fill
                  sizes="32px"
                  quality={50}
                  className="object-cover relative z-10"
                />
              )}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="truncate text-[11px] font-bold text-foreground leading-tight">{currentTrack.title}</span>
              <span className="text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground opacity-60">{currentIndex + 1} / {queue.length}</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <Button size="icon" variant="ghost" onClick={prevTrack} disabled={!isLooping && isFirst}
              className="h-8 w-8 text-muted-foreground hover:text-primary disabled:opacity-10 rounded-full">
              <SkipBack className="h-3.5 w-3.5 fill-current" />
            </Button>
            <Button size="icon" variant="secondary" onClick={togglePlay}
              className="h-8 w-8 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg shadow-primary/20">
              {isPlaying ? <Pause className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current ml-0.5" />}
            </Button>
            <Button size="icon" variant="ghost" onClick={nextTrack} disabled={!isLooping && isLast}
              className="h-8 w-8 text-muted-foreground hover:text-primary disabled:opacity-10 rounded-full">
              <SkipForward className="h-3.5 w-3.5 fill-current" />
            </Button>
            <div className="w-px h-4 bg-primary/10 mx-1" />
            <Button size="icon" variant="ghost" onClick={() => setIsCollapsed(false)}
              className="h-8 w-8 text-muted-foreground hover:text-primary rounded-full">
              <ChevronUp className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <div className="absolute top-0 left-0 right-0 h-[1.5px] bg-primary/10">
          <div className="h-full bg-primary transition-all duration-300"
            style={{ width: `${(progress / (duration || 1)) * 100}%` }} />
        </div>
      </div>
    );
  }

  const handleSeekEnd = () => {
    if (localProgress !== null) {
      seek(localProgress);
      setLocalProgress(null);
    }
  };

  const renderSeekBar = (ref: React.RefObject<HTMLInputElement | null>) => (
    <div className="flex items-center gap-3 text-[10px] font-black uppercase tracking-[0.1em] text-muted-foreground w-full group">
      <span className="w-10 text-right tabular-nums opacity-60 group-hover:opacity-100 transition-opacity">{fmtTime(displayProgress)}</span>
      <div className="relative flex-1 flex items-center h-8">
        <input
          ref={ref}
          type="range"
          value={displayProgress}
          min={0}
          max={duration || 100}
          step={0.1}
          onChange={(e) => setLocalProgress(parseFloat(e.target.value))}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerUp={(e) => {
            e.currentTarget.releasePointerCapture(e.pointerId);
            handleSeekEnd();
          }}
          onPointerCancel={(e) => {
            e.currentTarget.releasePointerCapture(e.pointerId);
            handleSeekEnd();
          }}
          style={{ touchAction: "none", fontSize: "16px" }}
          className={cn(
            "absolute inset-x-0 w-full h-2 rounded-full cursor-pointer accent-primary bg-zinc-800 transition-all appearance-none",
            isTransitioning ? "opacity-30 pointer-events-none" : "opacity-100"
          )}
        />
      </div>
      <span className="w-10 tabular-nums opacity-60 group-hover:opacity-100 transition-opacity">{fmtTime(duration)}</span>
    </div>
  );

  return (
    <div className="fixed bottom-0 left-0 right-0 z-[100] bg-black/90 backdrop-blur-3xl text-foreground border-t border-primary/10 animate-in slide-in-from-bottom duration-500 pb-safe">
      <Button size="icon" variant="ghost" onClick={() => setIsCollapsed(true)}
        className="absolute top-2 right-2 h-7 w-7 text-muted-foreground hover:text-primary hover:bg-primary/10 z-10 rounded-full"
        title="Collapse player">
        <ChevronDown className="h-4 w-4" />
      </Button>

      {/* Mobile Player */}
      <div className="md:hidden px-6 pt-4 pb-6 space-y-4">
        <div className="flex items-center gap-4 min-w-0 pr-8">
          <div className="h-12 w-12 rounded-2xl bg-zinc-900 flex items-center justify-center shrink-0 border border-primary/10 overflow-hidden shadow-2xl relative">
            <Music2 className="h-6 w-6 text-primary opacity-50 absolute" />
            {currentTrack.album_id && (
              <Image 
                src={`/api/cover/${currentTrack.album_id}`} 
                alt="" 
                fill
                sizes="48px"
                quality={50}
                className="object-cover relative z-10"
              />
            )}
          </div>
          <div className="flex flex-col min-w-0 flex-1">
            <span className="truncate text-base font-bold leading-tight tracking-tight">{currentTrack.title}</span>
            <Link href={contextHref}
              className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground hover:text-primary flex items-center gap-1.5 transition-colors truncate mt-1 opacity-70">
              <span className="truncate">{contextLabel}</span>
              <ExternalLink className="h-2.5 w-2.5 shrink-0" />
            </Link>
          </div>
        </div>

        {renderSeekBar(mobileRangeRef)}

        <div className="grid grid-cols-3 items-center pt-2">
          <div className="flex justify-start">
            <Button size="icon" variant="ghost" onClick={toggleLoop}
              className={cn("h-11 w-11 rounded-full transition-all", isLooping ? "text-primary bg-primary/10 shadow-inner" : "text-muted-foreground opacity-50")}>
              <Repeat className="h-5 w-5" />
            </Button>
          </div>
          
          <div className="flex items-center justify-center gap-4">
            <Button size="icon" variant="ghost" onClick={prevTrack} disabled={!isLooping && isFirst}
              className="h-12 w-12 text-foreground/80 hover:text-primary disabled:opacity-20 rounded-full bg-white/5 active:bg-white/10">
              <SkipBack className="h-7 w-7 fill-current" />
            </Button>
            <Button size="icon" variant="secondary" onClick={togglePlay}
              className="h-16 w-16 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 shadow-2xl shadow-primary/40 active:scale-95 transition-all flex-shrink-0">
              {isPlaying ? <Pause className="h-8 w-8 fill-current" /> : <Play className="h-8 w-8 fill-current ml-1" />}
            </Button>
            <Button size="icon" variant="ghost" onClick={nextTrack} disabled={!isLooping && isLast}
              className="h-12 w-12 text-foreground/80 hover:text-primary disabled:opacity-20 rounded-full bg-white/5 active:bg-white/10">
              <SkipForward className="h-7 w-7 fill-current" />
            </Button>
          </div>

          <div className="flex justify-end">
            <span className="text-[10px] text-muted-foreground font-black uppercase tracking-[0.3em] opacity-30 tabular-nums">
              {currentIndex + 1}/{queue.length}
            </span>
          </div>
        </div>
      </div>

      {/* Desktop Player */}
      <div className="hidden md:block px-8 py-5">
        <div className="max-w-7xl mx-auto grid grid-cols-[1fr_2fr_1fr] items-center gap-8">
          {/* Left: Track Info */}
          <div className="flex items-center gap-4 min-w-0">
            <div className="h-14 w-14 rounded-2xl bg-zinc-900 flex items-center justify-center shrink-0 overflow-hidden border border-primary/10 shadow-2xl relative">
              <Music2 className="h-7 w-7 text-primary opacity-40 absolute" />
              {currentTrack.album_id && (
                <Image 
                  src={`/api/cover/${currentTrack.album_id}`} 
                  alt="" 
                  fill
                  sizes="56px"
                  quality={50}
                  className="object-cover relative z-10"
                />
              )}
            </div>            <div className="flex flex-col min-w-0">
              <span className="truncate text-sm font-bold tracking-tight">{currentTrack.title}</span>
              <Link href={contextHref}
                className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground hover:text-primary flex items-center gap-1.5 transition-colors mt-1 opacity-70">
                <span className="truncate">{contextLabel}</span>
                <ExternalLink className="h-2.5 w-2.5 shrink-0" />
              </Link>
            </div>
          </div>

          {/* Center: Controls & Seek */}
          <div className="flex flex-col gap-2 w-full max-w-xl mx-auto">
            <div className="flex items-center justify-center gap-8">
              <Button size="icon" variant="ghost" onClick={toggleLoop}
                className={cn("h-9 w-9 rounded-full transition-all",
                  isLooping ? "text-primary bg-primary/5 shadow-inner" : "text-muted-foreground opacity-40 hover:opacity-100")}>
                <Repeat className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="ghost" onClick={prevTrack} disabled={!isLooping && isFirst}
                className="text-muted-foreground hover:text-primary hover:bg-primary/5 h-10 w-10 disabled:opacity-10 rounded-full">
                <SkipBack className="h-5 w-5 fill-current" />
              </Button>
              <Button size="icon" variant="secondary" onClick={togglePlay}
                className="h-14 w-14 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 shadow-xl shadow-primary/20 scale-105 active:scale-95 transition-all">
                {isPlaying ? <Pause className="h-6 w-6 fill-current" /> : <Play className="h-6 w-6 fill-current ml-1" />}
              </Button>
              <Button size="icon" variant="ghost" onClick={nextTrack} disabled={!isLooping && isLast}
                className="text-muted-foreground hover:text-primary hover:bg-primary/5 h-10 w-10 disabled:opacity-10 rounded-full">
                <SkipForward className="h-5 w-5 fill-current" />
              </Button>
              <div className="w-9" /> {/* Visual spacer to balance the loop button */}
            </div>
            {renderSeekBar(desktopRangeRef)}
          </div>

          {/* Right: Volume & Info */}
          <div className="flex items-center gap-6 justify-end">
            <div className="flex items-center gap-3 bg-muted/20 px-4 py-2.5 rounded-full border border-primary/5">
              <button onClick={() => {
                  const next = displayVolume === 0 ? 1 : 0;
                  setLocalVolume(null);
                  setVolume(next);
                }}
                className="text-muted-foreground hover:text-primary transition-colors shrink-0"
                title={displayVolume === 0 ? "Unmute" : "Mute"}>
                {displayVolume === 0 ? <VolumeX className="h-3.5 w-3.5" /> : displayVolume < 0.5 ? <Volume1 className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              </button>
              <input
                ref={volumeRangeRef}
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={displayVolume}
                onChange={(e) => {
                  const next = parseFloat(e.target.value);
                  setLocalVolume(next);
                  setVolume(next, { persist: false });
                }}
                onPointerUp={() => {
                  if (localVolume !== null) setVolume(localVolume);
                  setLocalVolume(null);
                }}
                onPointerCancel={() => {
                  if (localVolume !== null) setVolume(localVolume);
                  setLocalVolume(null);
                }}
                className="w-24 h-[3px] rounded-full cursor-pointer accent-primary bg-zinc-800 appearance-none hover:h-[4px] transition-all"
              />
            </div>
            <div className="flex flex-col items-end gap-1 border-l border-primary/10 pl-6 h-10 justify-center">
              <FormatBadge format={currentTrack.format} className="opacity-40 scale-75 origin-right" />
              <span className="text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground opacity-30 tabular-nums">
                {currentIndex + 1} OF {queue.length}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
