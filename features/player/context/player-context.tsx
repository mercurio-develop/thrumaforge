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
  setVolume: (v: number, options?: { persist?: boolean }) => void;
}

const PlayerContext = createContext<PlayerContextType | undefined>(undefined);

const STORAGE_KEY = "music-tracker-player-state";
const STALL_RECOVERY_MS = 3000;
const MAX_ERROR_RETRIES = 3;

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const initialProgressRef = useRef<number>(0);
  const lastSaveRef = useRef<number>(0);
  const progressRef = useRef<number>(0);
  const playRequestRef = useRef<number>(0);
  const nextTrackRef = useRef<() => void>(() => {});
  const prevTrackRef = useRef<() => void>(() => {});
  const intendedTrackIdRef = useRef<number | null>(null);
  const intendedTrackRef = useRef<Track | null>(null);
  const suppressPauseSyncRef = useRef(false);
  const errorRetryRef = useRef(0);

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

  const queueRef = useRef(queue);
  const currentIndexRef = useRef(currentIndex);
  const isLoopingRef = useRef(isLooping);
  const volumeRef = useRef(volume);
  const contextRef = useRef(context);
  const isPlayingRef = useRef(isPlaying);
  const currentTrackRef = useRef(currentTrack);

  useEffect(() => {
    queueRef.current = queue;
    currentIndexRef.current = currentIndex;
    isLoopingRef.current = isLooping;
    volumeRef.current = volume;
    contextRef.current = context;
    isPlayingRef.current = isPlaying;
    currentTrackRef.current = currentTrack;
  }, [queue, currentIndex, isLooping, volume, context, isPlaying, currentTrack]);

  const toggleLoop = useCallback(() => {
    setIsLooping(prev => !prev);
  }, []);

  const setVolume = useCallback((v: number, options?: { persist?: boolean }) => {
    const clamped = Math.max(0, Math.min(1, v));
    volumeRef.current = clamped;
    const audio = audioRef.current;
    if (audio) {
      // Some browsers emit a spurious pause when mutating volume on a streaming element.
      suppressPauseSyncRef.current = true;
      audio.volume = clamped;
      suppressPauseSyncRef.current = false;
    }
    if (options?.persist !== false) {
      setVolumeState(clamped);
    }
  }, []);

  const nextTrack = useCallback(() => {
    const q = queueRef.current;
    const idx = currentIndexRef.current;
    const loop = isLoopingRef.current;

    if (q.length === 0) return;
    const nextIdx = (idx + 1) % q.length;

    if (!loop && idx === q.length - 1) {
      suppressPauseSyncRef.current = true;
      audioRef.current?.pause();
      suppressPauseSyncRef.current = false;
      setIsPlaying(false);
      return;
    }

    const track = q[nextIdx];
    intendedTrackIdRef.current = track.id;
    intendedTrackRef.current = track;
    currentIndexRef.current = nextIdx;
    errorRetryRef.current = 0;

    setProgress(0);
    progressRef.current = 0;
    initialProgressRef.current = 0;
    setCurrentIndex(nextIdx);
    setCurrentTrack(track);
    setDuration(track.duration_sec || 0);
    setIsPlaying(true);
    setIsTransitioning(true);
  }, []);

  const prevTrack = useCallback(() => {
    const audio = audioRef.current;
    const q = queueRef.current;
    const idx = currentIndexRef.current;
    const loop = isLoopingRef.current;

    if (q.length === 0) return;

    if (!loop && idx === 0) {
      if (audio) {
        initialProgressRef.current = 0;
        audio.currentTime = 0;
      }
      setProgress(0);
      progressRef.current = 0;
      return;
    }

    const prevIdx = (idx - 1 + q.length) % q.length;
    const track = q[prevIdx];
    intendedTrackIdRef.current = track.id;
    intendedTrackRef.current = track;
    currentIndexRef.current = prevIdx;
    errorRetryRef.current = 0;

    setProgress(0);
    progressRef.current = 0;
    initialProgressRef.current = 0;
    setCurrentIndex(prevIdx);
    setCurrentTrack(track);
    setDuration(track.duration_sec || 0);
    setIsPlaying(true);
    setIsTransitioning(true);
  }, []);

  useEffect(() => {
    nextTrackRef.current = nextTrack;
    prevTrackRef.current = prevTrack;
  }, [nextTrack, prevTrack]);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !intendedTrackRef.current) return;

    if (audio.paused) {
      setIsPlaying(true);
      audio.play().catch((e) => {
        console.error("[PLAYER] Play failed:", e);
        setIsPlaying(false);
      });
    } else {
      suppressPauseSyncRef.current = true;
      audio.pause();
      suppressPauseSyncRef.current = false;
      setIsPlaying(false);
    }
  }, []);

  const seek = useCallback((time: number) => {
    if (!isFinite(time) || time < 0) return;
    if (audioRef.current) {
      initialProgressRef.current = 0;
      audioRef.current.currentTime = time;
      setProgress(time);
      progressRef.current = time;
    }
  }, []);

  const playTrack = useCallback((track: Track, newQueue?: Track[], newContext?: { type: "album" | "playlist"; id: number; name: string }) => {
    const requestId = ++playRequestRef.current;
    intendedTrackRef.current = track;
    intendedTrackIdRef.current = track.id;
    errorRetryRef.current = 0;
    console.log(`[PLAYER] playTrack request #${requestId}: ${track.title} (ID: ${track.id})`);

    setIsTransitioning(true);
    setProgress(0);
    progressRef.current = 0;
    initialProgressRef.current = 0;
    setDuration(track.duration_sec || 0);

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

    setIsPlaying(true);

    // Unlock audio context within the user-gesture handler (iOS/Safari).
    const audio = audioRef.current;
    if (audio) {
      audio.play().catch(() => {});
    }

    setTimeout(() => {
      if (requestId === playRequestRef.current) {
        setIsTransitioning(false);
      }
    }, 10000);
  }, [queue]);

  useEffect(() => {
    if (!currentTrack || !("mediaSession" in navigator)) return;

    navigator.mediaSession.metadata = new MediaMetadata({
      title: currentTrack.title,
      artist: currentTrack.artist_name || "Unknown Artist",
      album: context?.name || "Thrumaforge",
      artwork: [
        { src: `/api/cover/${currentTrack.album_id}?s=96`, sizes: "96x96", type: "image/jpeg" },
        { src: `/api/cover/${currentTrack.album_id}?s=128`, sizes: "128x128", type: "image/jpeg" },
        { src: `/api/cover/${currentTrack.album_id}?s=192`, sizes: "192x192", type: "image/jpeg" },
        { src: `/api/cover/${currentTrack.album_id}?s=256`, sizes: "256x256", type: "image/jpeg" },
        { src: `/api/cover/${currentTrack.album_id}?s=384`, sizes: "384x384", type: "image/jpeg" },
        { src: `/api/cover/${currentTrack.album_id}?s=512`, sizes: "512x512", type: "image/jpeg" },
      ],
    });

    navigator.mediaSession.setActionHandler("play", () => setIsPlaying(true));
    navigator.mediaSession.setActionHandler("pause", () => setIsPlaying(false));
    navigator.mediaSession.setActionHandler("previoustrack", () => prevTrackRef.current());
    navigator.mediaSession.setActionHandler("nexttrack", () => nextTrackRef.current());
    navigator.mediaSession.setActionHandler("seekto", (details) => {
      if (details.seekTime !== undefined) seek(details.seekTime);
    });
  }, [currentTrack, context, seek]);

  useEffect(() => {
    const audio = new Audio();
    audio.volume = volumeRef.current;
    audio.crossOrigin = "anonymous";
    audioRef.current = audio;

    let wakeLock: WakeLockSentinel | null = null;
    let stallTimer: ReturnType<typeof setTimeout> | null = null;

    const clearStallTimer = () => {
      if (stallTimer) {
        clearTimeout(stallTimer);
        stallTimer = null;
      }
    };

    const requestWakeLock = async () => {
      try {
        if (!("wakeLock" in navigator) || document.hidden) return;
        if (wakeLock) return;
        wakeLock = await navigator.wakeLock.request("screen");
        wakeLock.addEventListener("release", () => {
          wakeLock = null;
          if (document.visibilityState === "visible" && isPlayingRef.current && !audio.paused) {
            requestWakeLock();
          }
        });
      } catch (err) {
        console.warn("[PLAYER] Wake Lock error:", err);
      }
    };

    const releaseWakeLock = () => {
      wakeLock?.release().catch(() => {});
      wakeLock = null;
    };

    const recoverFromStall = () => {
      if (audio.paused || audio.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) return;

      const savedTime = progressRef.current;
      console.log(`[PLAYER] Recovering from stall at ${savedTime}s`);
      const onReady = () => {
        audio.removeEventListener("canplay", onReady);
        try {
          audio.currentTime = savedTime;
        } catch {
          /* ignore seek errors during recovery */
        }
        audio.play().catch(() => setIsPlaying(false));
      };
      audio.load();
      audio.addEventListener("canplay", onReady);
    };

    const handleTimeUpdate = () => {
      if (initialProgressRef.current > 0 && audio.currentTime < 1) {
        return;
      }

      if (Math.abs(audio.currentTime - progressRef.current) > 0.5) {
        setProgress(audio.currentTime);
        progressRef.current = audio.currentTime;

        if ("mediaSession" in navigator && isFinite(audio.duration)) {
          navigator.mediaSession.setPositionState({
            duration: audio.duration,
            playbackRate: audio.playbackRate,
            position: audio.currentTime,
          });
        }
      }
    };

    const handleDurationChange = () => {
      if (isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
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

    const handleError = (e: Event) => {
      const track = intendedTrackRef.current;
      console.error("[PLAYER] Audio Error", {
        event: e,
        code: audio.error?.code,
        message: audio.error?.message,
        src: audio.src,
        trackId: track?.id,
        trackTitle: track?.title,
      });

      setIsTransitioning(false);

      if (audio.error?.code === 2 || audio.error?.code === 4) {
        if (errorRetryRef.current >= MAX_ERROR_RETRIES) {
          errorRetryRef.current = 0;
          setIsPlaying(false);
          return;
        }
        errorRetryRef.current += 1;
        console.log(`[PLAYER] Attempting network retry (${errorRetryRef.current}/${MAX_ERROR_RETRIES})...`);
        setTimeout(() => {
          if (!audio || !isPlayingRef.current || !currentTrackRef.current) return;
          const savedTime = progressRef.current;
          const onReady = () => {
            audio.removeEventListener("canplay", onReady);
            try {
              audio.currentTime = savedTime;
            } catch {
              /* ignore */
            }
            audio.play().catch(() => setIsPlaying(false));
          };
          audio.load();
          audio.addEventListener("canplay", onReady);
        }, 2000);
      } else {
        setIsPlaying(false);
      }
    };

    const handlePlay = () => {
      errorRetryRef.current = 0;
      setIsPlaying(true);
      if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "playing";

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
      if (suppressPauseSyncRef.current) return;

      // Ignore spurious pauses (e.g. volume slider on streaming audio) while playback is intended.
      if (isPlayingRef.current) {
        audio.play().catch(() => setIsPlaying(false));
        return;
      }

      setIsPlaying(false);
      if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "paused";
      releaseWakeLock();
    };

    const handleWaiting = () => {
      clearStallTimer();
      stallTimer = setTimeout(recoverFromStall, STALL_RECOVERY_MS);
    };

    const handlePlaying = () => {
      clearStallTimer();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          queue: queueRef.current,
          currentIndex: currentIndexRef.current,
          progress: progressRef.current,
          isLooping: isLoopingRef.current,
          volume: volumeRef.current,
          context: contextRef.current,
        }));
        return;
      }

      if (isPlayingRef.current && audio.paused) {
        audio.play().catch(() => setIsPlaying(false));
      } else if (isPlayingRef.current && !audio.paused) {
        requestWakeLock();
      }
    };

    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("durationchange", handleDurationChange);
    audio.addEventListener("canplay", handleCanPlay);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("error", handleError);
    audio.addEventListener("waiting", handleWaiting);
    audio.addEventListener("playing", handlePlaying);
    audio.addEventListener("stalled", handleWaiting);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      clearStallTimer();
      releaseWakeLock();
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("durationchange", handleDurationChange);
      audio.removeEventListener("canplay", handleCanPlay);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("error", handleError);
      audio.removeEventListener("waiting", handleWaiting);
      audio.removeEventListener("playing", handlePlaying);
      audio.removeEventListener("stalled", handleWaiting);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      suppressPauseSyncRef.current = true;
      audio.pause();
      suppressPauseSyncRef.current = false;
      audio.src = "";
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.queue && parsed.queue.length > 0) {
          console.log("[PLAYER] Rehydrating state from localStorage", {
            queueLength: parsed.queue.length,
            currentIndex: parsed.currentIndex,
            progress: parsed.progress,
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
          if (parsed.volume !== undefined) setVolume(parsed.volume);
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

    save();
    if (!isPlaying) return;
    const id = setInterval(save, 5000);
    return () => clearInterval(id);
  }, [queue, currentIndex, currentTrack, isPlaying, isLooping, volume, context]);

  useEffect(() => {
    errorRetryRef.current = 0;
  }, [currentTrack?.id]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!currentTrack) {
      suppressPauseSyncRef.current = true;
      audio.pause();
      suppressPauseSyncRef.current = false;
      return;
    }

    const fullUrl = window.location.origin + `/api/stream/${currentTrack.id}`;
    let srcJustChanged = false;

    if (audio.src !== fullUrl) {
      console.log(`[PLAYER] Changing track to: ${currentTrack.title} (${currentTrack.id})`);
      suppressPauseSyncRef.current = true;
      audio.pause();
      suppressPauseSyncRef.current = false;
      audio.preload = "auto";
      audio.src = fullUrl;
      audio.load();
      srcJustChanged = true;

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
        }).catch((err) => {
          if (err.name === "AbortError" || err.message?.includes("interrupted")) {
            console.log("[PLAYER] Play aborted by browser (expected during rapid swaps)");
            return;
          }
          console.error("[PLAYER] Play failed:", err);
          setIsPlaying(false);
          setIsTransitioning(false);
        });
      };

      if (audio.readyState >= 2 && !srcJustChanged) {
        executePlay();
      } else {
        const onReady = () => {
          audio.removeEventListener("canplay", onReady);
          audio.removeEventListener("loadeddata", onReady);
          console.log(`[PLAYER] Ready event received for ${currentTrack.title}`);
          executePlay();
        };
        audio.addEventListener("canplay", onReady);
        audio.addEventListener("loadeddata", onReady);
        return () => {
          audio.removeEventListener("canplay", onReady);
          audio.removeEventListener("loadeddata", onReady);
        };
      }
    } else {
      suppressPauseSyncRef.current = true;
      audio.pause();
      suppressPauseSyncRef.current = false;
      setIsTransitioning(false);
    }
  }, [currentTrack, isPlaying]);

  useEffect(() => {
    if (isPlaying && currentTrack) {
      const trackId = currentTrack.id;
      const title = currentTrack.title;
      const artist = currentTrack.artist_name || "Unknown Artist";

      const timeout = setTimeout(() => {
        fetch("/api/activity", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "listened_to",
            message: `is listening to ${title} by ${artist}`,
            targetType: "track",
            targetId: trackId,
          }),
        }).catch(() => {});
      }, 5000);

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
