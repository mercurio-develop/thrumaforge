"use client";

import React, { createContext, useContext, useState, useRef, useEffect, useCallback } from "react";
import type { Track } from "@/lib/types";

interface PlayerContextType {
  currentTrack: Track | null;
  queue: Track[];
  isPlaying: boolean;
  playTrack: (track: Track, queue?: Track[], context?: { type: "album" | "playlist"; id: number; name: string }) => void;
  togglePlay: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
  currentIndex: number;
  progress: number;
  duration: number;
  seek: (time: number) => void;
  context: { type: "album" | "playlist"; id: number; name: string } | null;
  isTransitioning: boolean;
  isLooping: boolean;
  toggleLoop: () => void;
  volume: number;
  setVolume: (v: number) => void;
}

const PlayerContext = createContext<PlayerContextType | undefined>(undefined);

const STORAGE_KEY = "music-tracker-player-state";

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const initialProgressRef = useRef<number>(0);
  const lastSaveRef = useRef<number>(0);
  const playRequestRef = useRef<number>(0);
  const nextTrackRef = useRef<() => void>(() => {});
  const intendedTrackIdRef = useRef<number | null>(null);
  const intendedTrackRef = useRef<Track | null>(null);

  const [queue, setQueue] = useState<Track[]>([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isLooping, setIsLooping] = useState(false);
  const [volume, setVolumeState] = useState(1);
  const [context, setContext] = useState<{ type: "album" | "playlist"; id: number; name: string } | null>(null);
  const lastLoggedTrackRef = useRef<number | null>(null);

  useEffect(() => {
    if (currentTrack && isPlaying && lastLoggedTrackRef.current !== currentTrack.id) {
      lastLoggedTrackRef.current = currentTrack.id;
      fetch("/api/activity", {
        method: "POST",
        body: JSON.stringify({
          action: "listened_to",
          message: `is listening to "${currentTrack.title}" by ${currentTrack.artist_name || "Unknown Artist"}`,
          targetType: "track",
          targetId: currentTrack.id
        })
      }).catch(() => {});
    }
  }, [currentTrack, isPlaying]);

  const toggleLoop = useCallback(() => {
    setIsLooping(prev => !prev);
  }, []);

  const setVolume = useCallback((v: number) => {
    const clamped = Math.max(0, Math.min(1, v));
    setVolumeState(clamped);
    if (audioRef.current) audioRef.current.volume = clamped;
  }, []);

  const nextTrack = useCallback(() => {
    if (queue.length === 0) return;
    const nextIdx = (currentIndex + 1) % queue.length;
    
    // If not looping and we've reached the end, don't advance
    if (!isLooping && currentIndex === queue.length - 1) {
      return;
    }

    const track = queue[nextIdx];
    intendedTrackIdRef.current = track.id;
    setCurrentIndex(nextIdx);
    setCurrentTrack(track);
    setIsPlaying(true);
  }, [queue, currentIndex, isLooping]);

  const prevTrack = useCallback(() => {
    if (queue.length === 0) return;
    
    // If not looping and we're at the start, don't go back
    if (!isLooping && currentIndex === 0) {
      return;
    }

    const prevIdx = (currentIndex - 1 + queue.length) % queue.length;
    const track = queue[prevIdx];
    intendedTrackIdRef.current = track.id;
    setCurrentIndex(prevIdx);
    setCurrentTrack(track);
    setIsPlaying(true);
  }, [queue, currentIndex, isLooping]);

  useEffect(() => {
    nextTrackRef.current = nextTrack;
  }, [nextTrack]);

  const togglePlay = useCallback(() => {
    if (!currentTrack) return;
    setIsPlaying(prev => !prev);
  }, [currentTrack]);

  const seek = useCallback((time: number) => {
    if (!isFinite(time) || time < 0) return;
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setProgress(time);
    }
  }, []);

  const playTrack = useCallback((track: Track, newQueue?: Track[], newContext?: { type: "album" | "playlist"; id: number; name: string }) => {
    const requestId = ++playRequestRef.current;
    intendedTrackRef.current = track;
    intendedTrackIdRef.current = track.id;
    console.log(`[PLAYER] playTrack request #${requestId}: ${track.title} (ID: ${track.id})`);
    
    const audio = audioRef.current;
    if (!audio) {
      console.error("[PLAYER] No audio element found during playTrack");
      return;
    }

    // Immediate cleanup to stop old state from lingering
    setIsTransitioning(true);
    setIsPlaying(false); // Force false then true triggers effect cleanly
    audio.pause();

    // Set src NOW while still in user gesture context.
    const fullUrl = window.location.origin + `/api/stream/${track.id}`;
    audio.pause();
    audio.preload = "auto";
    audio.src = fullUrl;
    audio.load();
    audio.play().catch(() => {
      // Expected: may abort because state hasn't settled yet.
      // The important thing is this call happened inside the gesture handler.
    });

    setProgress(0);
    setDuration(0);

    // Atomic update
    if (newQueue) {
      setQueue(newQueue);
      const index = newQueue.findIndex((t) => t.id === track.id);
      setCurrentIndex(index >= 0 ? index : 0);
      setCurrentTrack(track);
      if (newContext) setContext(newContext);
    } else {
      const index = queue.findIndex((t) => t.id === track.id);
      if (index >= 0) {
        setCurrentIndex(index);
        setCurrentTrack(track);
      } else {
        setQueue([track]);
        setCurrentIndex(0);
        setCurrentTrack(track);
        setContext(null);
      }
    }

    // Small delay before setting isPlaying to true to ensure React flushes
    // the 'isPlaying = false' state first if it was already playing.
    setTimeout(() => {
      if (requestId === playRequestRef.current) {
        setIsPlaying(true);
      }
    }, 10);

    // Safety timeout
    setTimeout(() => {
      if (requestId === playRequestRef.current) {
        setIsTransitioning(false);
      }
    }, 10000);
  }, [queue]);

  // Sync volume to audio element whenever it changes
  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  // 1. One-time audio initialization
  useEffect(() => {
    const audio = new Audio();
    audio.volume = volume;
    audio.crossOrigin = "anonymous";
    audioRef.current = audio;

    const handleTimeUpdate = () => {
      setProgress(prev => {
        if (Math.abs(audio.currentTime - prev) < 0.25) return prev;
        return audio.currentTime;
      });
    };
    
    const handleDurationChange = () => setDuration(audio.duration);
    const handleLoadedMetadata = () => {
      if (initialProgressRef.current > 0) {
        audio.currentTime = initialProgressRef.current;
        initialProgressRef.current = 0; 
      }
    };
    const handleEnded = () => {
      setTimeout(() => nextTrackRef.current(), 100);
    };
    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    const handleError = (e: any) => {
      const audio = audioRef.current;
      const track = intendedTrackRef.current;
      console.error("[PLAYER] Audio Error", {
        event: e,
        code: audio?.error?.code,
        message: audio?.error?.message,
        src: audio?.src,
        trackId: track?.id,
        trackTitle: track?.title
      });
      setIsPlaying(false);
    };

    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("durationchange", handleDurationChange);
    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("error", handleError);

    return () => {
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("durationchange", handleDurationChange);
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("error", handleError);
      audio.pause();
      audio.src = "";
      audioRef.current = null;
    };
  }, []);

  // 2. Separate one-time rehydration
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.queue && parsed.queue.length > 0) {
          console.log("[PLAYER] Rehydrating state from localStorage", { 
            queueLength: parsed.queue.length, 
            currentIndex: parsed.currentIndex,
            progress: parsed.progress
          });
          setQueue(parsed.queue);
          const idx = parsed.currentIndex ?? 0;
          const track = parsed.queue[idx] || null;
          setCurrentIndex(idx);
          setCurrentTrack(track);
          if (track) {
            intendedTrackIdRef.current = track.id;
          }
          setProgress(parsed.progress);
          setIsLooping(!!parsed.isLooping);
          if (parsed.volume !== undefined) setVolumeState(parsed.volume);
          setContext(parsed.context || null);
          initialProgressRef.current = parsed.progress;
        }
      } else {
        console.log("[PLAYER] No saved state found in localStorage");
      }
    } catch (e) {
      console.error("[PLAYER] Failed to rehydrate player state:", e);
    }
  }, []);

  // Persist state
  useEffect(() => {
    if (queue.length > 0) {
      const now = Date.now();
      const shouldSave = now - lastSaveRef.current > 2000 || !isPlaying;
      
      if (shouldSave) {
        console.log("[PLAYER] Saving state to localStorage", { 
          queueLength: queue.length, 
          currentIndex, 
          trackId: currentTrack?.id,
          progress, 
          isPlaying 
        });
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            queue,
            currentIndex,
            progress,
            isLooping,
            volume,
            context,
          })
        );
        lastSaveRef.current = now;
      }
    }
  }, [queue, currentIndex, currentTrack, progress, isPlaying, isLooping, volume, context]);

  // Unified effect — src change + playback
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!currentTrack) {
      audio.pause();
      return;
    }

    const streamUrl = `/api/stream/${currentTrack.id}`;
    const fullUrl = window.location.origin + streamUrl;
    let srcJustChanged = false;

    if (audio.src !== fullUrl) {
      console.log(`[PLAYER] Changing track to: ${currentTrack.title} (${currentTrack.id})`);
      // When changing SRC, we MUST pause first to avoid browser play/pause races
      audio.pause();
      audio.preload = "auto";
      audio.src = fullUrl;
      audio.load();
      srcJustChanged = true;
    }

    if (isPlaying) {
      console.log(`[PLAYER] Intent: PLAY ${currentTrack.title} (readyState: ${audio.readyState}, srcChanged: ${srcJustChanged})`);
      
      const executePlay = () => {
        if (currentTrack.id !== intendedTrackIdRef.current) {
          console.log(`[PLAYER] Play aborted: track ${currentTrack.id} is no longer intended`);
          return;
        }

        audio.play().then(() => {
          console.log(`[PLAYER] Play success: ${currentTrack.title}`);
          setIsTransitioning(false);
        }).catch(err => {
          if (err.name === "AbortError") {
            console.log("[PLAYER] Play aborted by browser (expected during rapid swaps)");
            return;
          }
          console.error("[PLAYER] Play failed:", err);
          setIsPlaying(false);
          setIsTransitioning(false);
        });
      };

      // If source is already ready, or we didn't change it, play immediately
      if (audio.readyState >= 2) {
        // Even if ready, if we just changed src, wait one tick to ensure 
        // the browser has processed the load() and cleared old buffers
        if (srcJustChanged) {
          setTimeout(executePlay, 50);
        } else {
          executePlay();
        }
      } else {
        // Not ready yet, wait for events
        const onReady = () => {
          audio.removeEventListener("canplay", onReady);
          audio.removeEventListener("loadstart", onReady);
          console.log(`[PLAYER] Ready event received for ${currentTrack.title}`);
          executePlay();
        };
        audio.addEventListener("canplay", onReady);
        // Backup for some browsers/formats
        audio.addEventListener("loadstart", onReady);
        return () => {
          audio.removeEventListener("canplay", onReady);
          audio.removeEventListener("loadstart", onReady);
        };
      }
    } else {
      audio.pause();
      // If we aren't supposed to be playing, we aren't transitioning
      setIsTransitioning(false);
    }
  }, [currentTrack, isPlaying]);

  return (
    <PlayerContext.Provider
      value={{
        currentTrack,
        queue,
        isPlaying,
        playTrack,
        togglePlay,
        nextTrack,
        prevTrack,
        currentIndex,
        progress,
        duration,
        seek,
        context,
        isTransitioning,
        isLooping,
        toggleLoop,
        volume,
        setVolume,
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  const context = useContext(PlayerContext);
  if (context === undefined) {
    throw new Error("usePlayer must be used within a PlayerProvider");
  }
  return context;
}
