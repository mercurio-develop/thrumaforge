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
  const progressRef = useRef<number>(0);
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

  const toggleLoop = useCallback(() => {
    setIsLooping(prev => !prev);
  }, []);

  const setVolume = useCallback((v: number) => {
    const clamped = Math.max(0, Math.min(1, v));
    setVolumeState(clamped);
    if (audioRef.current) audioRef.current.volume = clamped;
  }, []);

  const nextTrack = useCallback(() => {
    const audio = audioRef.current;
    const q = queueRef.current;
    const idx = currentIndexRef.current;
    const loop = isLoopingRef.current;

    if (q.length === 0) return;
    const nextIdx = (idx + 1) % q.length;
    
    // If not looping and we've reached the end, don't advance
    if (!loop && idx === q.length - 1) {
      if (audio) audio.pause();
      setIsPlaying(false);
      return;
    }

    const track = q[nextIdx];
    intendedTrackIdRef.current = track.id;
    intendedTrackRef.current = track;
    currentIndexRef.current = nextIdx;
    
    // Explicitly wipe progress for the new track
    setProgress(0);
    progressRef.current = 0;
    initialProgressRef.current = 0;
    
    if (audio) {
      const fullUrl = window.location.origin + `/api/stream/${track.id}`;
      audio.pause();
      audio.preload = "auto";
      audio.src = fullUrl;
      audio.load();
      audio.play().catch(e => console.error("[PLAYER] Background auto-advance failed:", e));
    }

    setCurrentIndex(nextIdx);
    setCurrentTrack(track);
    setDuration(track.duration_sec || 0);
    setIsPlaying(true);
  }, []);

  const prevTrack = useCallback(() => {
    const audio = audioRef.current;
    const q = queueRef.current;
    const idx = currentIndexRef.current;
    const loop = isLoopingRef.current;

    if (q.length === 0) return;
    
    // If not looping and we're at the start, don't go back
    if (!loop && idx === 0) {
      if (audio) {
        audio.currentTime = 0;
      }
      setProgress(0);
      progressRef.current = 0;
      initialProgressRef.current = 0;
      return;
    }

    const prevIdx = (idx - 1 + q.length) % q.length;
    const track = q[prevIdx];
    intendedTrackIdRef.current = track.id;
    intendedTrackRef.current = track;
    currentIndexRef.current = prevIdx;
    
    // Explicitly wipe progress for the new track
    setProgress(0);
    progressRef.current = 0;
    initialProgressRef.current = 0;
    
    if (audio) {
      const fullUrl = window.location.origin + `/api/stream/${track.id}`;
      audio.pause();
      audio.preload = "auto";
      audio.src = fullUrl;
      audio.load();
      audio.play().catch(e => console.error("[PLAYER] Background auto-advance failed:", e));
    }

    setCurrentIndex(prevIdx);
    setCurrentTrack(track);
    setDuration(track.duration_sec || 0);
    setIsPlaying(true);
  }, []);

  useEffect(() => {
    nextTrackRef.current = nextTrack;
  }, [nextTrack]);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !intendedTrackRef.current) return;
    
    if (audio.paused) {
      audio.play().catch(e => console.error("[PLAYER] Play failed:", e));
      setIsPlaying(true);
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  }, []);

  const seek = useCallback((time: number) => {
    if (!isFinite(time) || time < 0) return;
    if (audioRef.current) {
      initialProgressRef.current = 0;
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
    progressRef.current = 0;
    initialProgressRef.current = 0;
    setDuration(track.duration_sec || 0);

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

    const updateMediaSession = () => {
      if (!currentTrack || !('mediaSession' in navigator)) return;
      
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.artist_name || "Unknown Artist",
        album: context?.name || "Thrumaforge",
        artwork: [
          { src: `/api/cover/${currentTrack.album_id}?s=96`, sizes: '96x96', type: 'image/jpeg' },
          { src: `/api/cover/${currentTrack.album_id}?s=128`, sizes: '128x128', type: 'image/jpeg' },
          { src: `/api/cover/${currentTrack.album_id}?s=192`, sizes: '192x192', type: 'image/jpeg' },
          { src: `/api/cover/${currentTrack.album_id}?s=256`, sizes: '256x256', type: 'image/jpeg' },
          { src: `/api/cover/${currentTrack.album_id}?s=384`, sizes: '384x384', type: 'image/jpeg' },
          { src: `/api/cover/${currentTrack.album_id}?s=512`, sizes: '512x512', type: 'image/jpeg' },
        ]
      });

      navigator.mediaSession.setActionHandler('play', () => setIsPlaying(true));
      navigator.mediaSession.setActionHandler('pause', () => setIsPlaying(false));
      navigator.mediaSession.setActionHandler('previoustrack', prevTrack);
      navigator.mediaSession.setActionHandler('nexttrack', nextTrack);
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (details.seekTime !== undefined) seek(details.seekTime);
      });
    };

    const handleTimeUpdate = () => {
      // If we are waiting to apply an initial seek, ignore time updates of 0
      if (initialProgressRef.current > 0 && audio.currentTime < 1) {
        return; 
      }

      if (Math.abs(audio.currentTime - progressRef.current) > 0.5) {
        setProgress(audio.currentTime);
        progressRef.current = audio.currentTime;
        
        if ('mediaSession' in navigator && isFinite(audio.duration)) {
          navigator.mediaSession.setPositionState({
            duration: audio.duration,
            playbackRate: audio.playbackRate,
            position: audio.currentTime
          });
        }
      }
    };
    
    const handleDurationChange = () => {
      if (isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };

    const handleLoadedMetadata = () => {
      updateMediaSession();
    };

    const handleCanPlay = () => {
      if (initialProgressRef.current > 0) {
        console.log(`[PLAYER] Applying initial progress: ${initialProgressRef.current}`);
        try {
          audio.currentTime = initialProgressRef.current;
          initialProgressRef.current = 0; 
        } catch (err) {
          console.warn("[PLAYER] Failed to seek to initial progress on canplay", err);
        }
      }
    };

    const handleEnded = () => {
      console.log("[PLAYER] Track ended, advancing to next...");
      nextTrackRef.current();
    };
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
      
      setIsTransitioning(false);

      // Auto-retry once on network errors (mobile)
      if (audio?.error?.code === 2 || audio?.error?.code === 4) {
        console.log("[PLAYER] Attempting network retry...");
        setTimeout(() => {
          if (audio && isPlaying && currentTrack) {
            audio.load();
            audio.play().catch(() => {});
          }
        }, 2000);
      } else {
        setIsPlaying(false);
      }
    };

    // 3. Screen Wake Lock (Mobile)
    let wakeLock: any = null;
    const requestWakeLock = async () => {
      try {
        if ('wakeLock' in navigator && isPlaying) {
          wakeLock = await (navigator as any).wakeLock.request('screen');
        }
      } catch (err) {
        console.warn("[PLAYER] Wake Lock error:", err);
      }
    };

    const handlePlay = () => {
      setIsPlaying(true);
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing';

      // Safari often zeroes out currentTime when transitioning from paused to playing
      // without prior interaction. Re-apply the initial seek here as it is guaranteed to work.
      if (initialProgressRef.current > 0) {
        console.log(`[PLAYER] Forcing seek to initial progress upon play: ${initialProgressRef.current}`);
        try {
          audio.currentTime = initialProgressRef.current;
        } catch (e) {
          console.warn("[PLAYER] Failed to seek to initial progress in play event", e);
        }
        initialProgressRef.current = 0;
      }

      requestWakeLock();
    };
    const handlePause = () => {
      setIsPlaying(false);
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
      if (wakeLock) {
        wakeLock.release();
        wakeLock = null;
      }
    };

    // Save on background (Mobile)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          queue: queueRef.current, 
          currentIndex: currentIndexRef.current, 
          progress: progressRef.current,
          isLooping: isLoopingRef.current, 
          volume: volumeRef.current, 
          context: contextRef.current,
        }));
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("durationchange", handleDurationChange);
    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("canplay", handleCanPlay);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("error", handleError);

    return () => {
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("durationchange", handleDurationChange);
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("canplay", handleCanPlay);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("error", handleError);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      audio.pause();
      audio.src = "";
      audioRef.current = null;
    };
  }, []);

  // Refs to keep values sync'd for the background saver without re-running initialization effect
  const queueRef = useRef(queue);
  const currentIndexRef = useRef(currentIndex);
  const isLoopingRef = useRef(isLooping);
  const volumeRef = useRef(volume);
  const contextRef = useRef(context);

  useEffect(() => {
    queueRef.current = queue;
    currentIndexRef.current = currentIndex;
    isLoopingRef.current = isLooping;
    volumeRef.current = volume;
    contextRef.current = context;
  }, [queue, currentIndex, isLooping, volume, context]);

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
            intendedTrackRef.current = track;
            setDuration(track.duration_sec || 0);
          }
          setProgress(parsed.progress || 0);
          progressRef.current = parsed.progress || 0;
          setIsLooping(!!parsed.isLooping);
          if (parsed.volume !== undefined) setVolumeState(parsed.volume);
          setContext(parsed.context || null);
          initialProgressRef.current = parsed.progress || 0;
        }
      } else {
        console.log("[PLAYER] No saved state found in localStorage");
      }
    } catch (e) {
      console.error("[PLAYER] Failed to rehydrate player state:", e);
    }
  }, []);

  // Persist state — progress read from ref to avoid running every 0.25s
  useEffect(() => {
    if (queue.length === 0) return;

    const save = () => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          queue, currentIndex, progress: progressRef.current,
          isLooping, volume, context,
        }));
        lastSaveRef.current = Date.now();
      } catch (e) {
        console.warn("[PLAYER] Failed to save state to localStorage:", e);
      }
    };

    save(); // immediate save on any meaningful state change
    if (!isPlaying) return;
    const id = setInterval(save, 5000); // periodic save while playing
    return () => clearInterval(id);
  }, [queue, currentIndex, currentTrack, isPlaying, isLooping, volume, context]);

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
      
      // Only reset progress to 0 if this isn't an initial load from localStorage
      if (initialProgressRef.current === 0) {
        setProgress(0);
        progressRef.current = 0;
      }
      setDuration(currentTrack.duration_sec || 0);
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
          if (err.name === "AbortError" || err.message?.includes("interrupted")) {
            console.log("[PLAYER] Play aborted by browser (expected during rapid swaps)");
            return;
          }
          console.error("[PLAYER] Play failed:", err);
          setIsPlaying(false);
          setIsTransitioning(false);
        });
      };

      // If source is already ready, or we didn't change it, play immediately
      // readyState 2 = HAVE_CURRENT_DATA, 3 = HAVE_FUTURE_DATA, 4 = HAVE_ENOUGH_DATA
      if (audio.readyState >= 2 && !srcJustChanged) {
        executePlay();
      } else {
        // Not ready yet, wait for events
        const onReady = () => {
          audio.removeEventListener("canplay", onReady);
          audio.removeEventListener("loadeddata", onReady);
          console.log(`[PLAYER] Ready event received for ${currentTrack.title}`);
          executePlay();
        };
        audio.addEventListener("canplay", onReady);
        // Backup for some browsers/formats (loadeddata guarantees at least the first frame)
        audio.addEventListener("loadeddata", onReady);
        return () => {
          audio.removeEventListener("canplay", onReady);
          audio.removeEventListener("loadeddata", onReady);
        };
      }
    } else {
      audio.pause();
      // If we aren't supposed to be playing, we aren't transitioning
      setIsTransitioning(false);
    }
  }, [currentTrack, isPlaying]);

  // Log track plays
  useEffect(() => {
    if (isPlaying && currentTrack) {
      const trackId = currentTrack.id;
      const title = currentTrack.title;
      const artist = currentTrack.artist_name || "Unknown Artist";
      
      // Delay logging slightly to avoid spamming on rapid skips
      const timeout = setTimeout(() => {
        fetch("/api/activity", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "listened_to",
            message: `is listening to ${title} by ${artist}`,
            targetType: "track",
            targetId: trackId
          })
        }).catch(() => {});
      }, 5000); // Only log if played for 5 seconds

      return () => clearTimeout(timeout);
    }
  }, [currentTrack?.id, isPlaying]);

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
