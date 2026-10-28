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
const SWAP_GUARD_MS = 1500;
// Streaming/range responses often pause slightly before reported duration and may
// never fire `ended`. Keep this generous so we advance instead of replaying.
const NEAR_END_SEC = 1.0;

// play() promises are rejected with AbortError whenever the source changes; that is not a failure.
const isAbortError = (err: unknown) =>
  err instanceof DOMException && (err.name === "AbortError" || err.message.includes("interrupted"));

const streamUrlFor = (trackId: number) =>
  new URL(`/api/stream/${trackId}`, window.location.origin).href;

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
  // True while we are swapping sources (next/prev/playTrack). Pause events during this window are noise.
  const swappingRef = useRef(false);
  const swapGuardTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Bumped on every source start. An auto-advance is allowed once per generation, so ended +
  // near-end fallback cannot double-skip, and a missing "playing" event cannot block the next song.
  const playGenRef = useRef(0);
  const advancedGenRef = useRef(-1);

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

  const beginSwapGuard = useCallback(() => {
    swappingRef.current = true;
    suppressPauseSyncRef.current = true;
    if (swapGuardTimerRef.current) clearTimeout(swapGuardTimerRef.current);
    swapGuardTimerRef.current = setTimeout(() => {
      suppressPauseSyncRef.current = false;
      swappingRef.current = false;
      swapGuardTimerRef.current = null;
    }, SWAP_GUARD_MS);
  }, []);

  const endSwapGuard = useCallback(() => {
    if (swapGuardTimerRef.current) {
      clearTimeout(swapGuardTimerRef.current);
      swapGuardTimerRef.current = null;
    }
    suppressPauseSyncRef.current = false;
    swappingRef.current = false;
  }, []);

  // If refs drifted from the track we were actually playing, snap the index back so
  // "next" cannot think the album is over while songs remain.
  const resolveQueueIndex = useCallback(() => {
    const q = queueRef.current;
    let idx = currentIndexRef.current;
    const playing = intendedTrackRef.current;
    if (!playing || q.length === 0) return idx;
    if (idx >= 0 && idx < q.length && q[idx]?.id === playing.id) return idx;
    const found = q.findIndex((t) => t.id === playing.id);
    if (found >= 0) {
      console.warn(`[PLAYER] Healing stale queue index ${idx} → ${found} for "${playing.title}"`);
      currentIndexRef.current = found;
      return found;
    }
    return idx;
  }, []);

  // Switch the source and kick play in the same call stack as the triggering event, so mobile
  // browsers keep the audio session alive between tracks while the page is in the background.
  // The React effect will also call play once the element is ready; early failures here are OK.
  const startTrackAudio = useCallback((track: Track) => {
    const audio = audioRef.current;
    if (!audio) return;
    const fullUrl = streamUrlFor(track.id);
    playGenRef.current += 1;
    beginSwapGuard();
    if (audio.src !== fullUrl) {
      audio.pause();
      audio.preload = "auto";
      audio.src = fullUrl;
      audio.load();
    }
    audio.play().catch((err) => {
      if (!isAbortError(err)) console.warn("[PLAYER] Early play failed, waiting for canplay:", err);
    });
  }, [beginSwapGuard]);

  const nextTrack = useCallback(() => {
    const q = queueRef.current;
    const loop = isLoopingRef.current;
    const idx = resolveQueueIndex();

    if (q.length === 0) {
      advancedGenRef.current = -1;
      return;
    }

    // Only stop when we are truly on the last queued song (unless looping).
    if (!loop && idx >= q.length - 1) {
      console.log(`[PLAYER] End of queue (${q.length} tracks) — stopping`);
      // Nothing was advanced: let this track's next end advance again (e.g. after enabling repeat).
      advancedGenRef.current = -1;
      isPlayingRef.current = false;
      suppressPauseSyncRef.current = true;
      audioRef.current?.pause();
      suppressPauseSyncRef.current = false;
      setIsPlaying(false);
      setIsTransitioning(false);
      return;
    }

    const nextIdx = (idx + 1) % q.length;
    const track = q[nextIdx];
    if (!track) {
      advancedGenRef.current = -1;
      return;
    }

    console.log(`[PLAYER] Advancing ${idx + 1}/${q.length} → ${nextIdx + 1}/${q.length}: ${track.title}`);
    intendedTrackIdRef.current = track.id;
    intendedTrackRef.current = track;
    currentIndexRef.current = nextIdx;
    currentTrackRef.current = track;
    isPlayingRef.current = true;
    errorRetryRef.current = 0;
    startTrackAudio(track);

    setProgress(0);
    progressRef.current = 0;
    initialProgressRef.current = 0;
    setCurrentIndex(nextIdx);
    setCurrentTrack(track);
    setDuration(track.duration_sec || 0);
    setIsPlaying(true);
    setIsTransitioning(true);
  }, [startTrackAudio, resolveQueueIndex]);

  const prevTrack = useCallback(() => {
    const audio = audioRef.current;
    const q = queueRef.current;
    const loop = isLoopingRef.current;
    const idx = resolveQueueIndex();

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
    currentTrackRef.current = track;
    isPlayingRef.current = true;
    errorRetryRef.current = 0;
    startTrackAudio(track);

    setProgress(0);
    progressRef.current = 0;
    initialProgressRef.current = 0;
    setCurrentIndex(prevIdx);
    setCurrentTrack(track);
    setDuration(track.duration_sec || 0);
    setIsPlaying(true);
    setIsTransitioning(true);
  }, [startTrackAudio, resolveQueueIndex]);

  useEffect(() => {
    nextTrackRef.current = nextTrack;
    prevTrackRef.current = prevTrack;
  }, [nextTrack, prevTrack]);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !intendedTrackRef.current) return;

    if (audio.paused) {
      isPlayingRef.current = true;
      setIsPlaying(true);
      audio.play().catch((e) => {
        console.error("[PLAYER] Play failed:", e);
        isPlayingRef.current = false;
        setIsPlaying(false);
      });
    } else {
      isPlayingRef.current = false;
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
    currentTrackRef.current = track;
    isPlayingRef.current = true;
    errorRetryRef.current = 0;
    console.log(`[PLAYER] playTrack request #${requestId}: ${track.title} (ID: ${track.id})`);

    setIsTransitioning(true);
    setProgress(0);
    progressRef.current = 0;
    initialProgressRef.current = 0;
    setDuration(track.duration_sec || 0);

    if (newQueue) {
      // Sync refs immediately so ended/next cannot see a stale empty/short queue.
      queueRef.current = newQueue;
      const index = newQueue.findIndex((t) => t.id === track.id);
      const nextIndex = index >= 0 ? index : 0;
      currentIndexRef.current = nextIndex;
      setQueue(newQueue);
      setCurrentIndex(nextIndex);
      setCurrentTrack(track);
      if (newContext) {
        contextRef.current = newContext;
        setContext(newContext);
      }
    } else {
      const index = queueRef.current.findIndex((t) => t.id === track.id);
      if (index >= 0) {
        currentIndexRef.current = index;
        setCurrentIndex(index);
        setCurrentTrack(track);
      } else {
        queueRef.current = [track];
        currentIndexRef.current = 0;
        setQueue([track]);
        setCurrentIndex(0);
        setCurrentTrack(track);
        contextRef.current = null;
        setContext(null);
      }
    }

    setIsPlaying(true);
    startTrackAudio(track);

    setTimeout(() => {
      if (requestId === playRequestRef.current) {
        setIsTransitioning(false);
      }
    }, 10000);
  }, [startTrackAudio]);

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

    navigator.mediaSession.setActionHandler("play", () => {
      isPlayingRef.current = true;
      setIsPlaying(true);
      audioRef.current?.play().catch(() => {});
    });
    navigator.mediaSession.setActionHandler("pause", () => {
      isPlayingRef.current = false;
      suppressPauseSyncRef.current = true;
      audioRef.current?.pause();
      suppressPauseSyncRef.current = false;
      setIsPlaying(false);
    });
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

    // Prefer element duration; fall back to DB length when the stream never reports one.
    const mediaDurationSec = () => {
      if (isFinite(audio.duration) && audio.duration > 0) return audio.duration;
      const fromDb = intendedTrackRef.current?.duration_sec;
      if (typeof fromDb === "number" && isFinite(fromDb) && fromDb > 0) return fromDb;
      return NaN;
    };

    // True when the current source has finished (or is close enough that calling
    // play() would restart the same song instead of continuing the album).
    const isMediaExhausted = () => {
      if (audio.ended) return true;
      const dur = mediaDurationSec();
      if (!isFinite(dur) || dur <= 0) return false;
      if (audio.currentTime >= dur - NEAR_END_SEC) return true;
      try {
        if (audio.buffered.length > 0) {
          const bufferedEnd = audio.buffered.end(audio.buffered.length - 1);
          if (
            bufferedEnd >= dur - NEAR_END_SEC &&
            audio.currentTime >= bufferedEnd - NEAR_END_SEC &&
            audio.readyState < HTMLMediaElement.HAVE_FUTURE_DATA
          ) {
            return true;
          }
        }
      } catch {
        /* ignore InvalidStateError on buffered */
      }
      return false;
    };

    const requestAdvance = (reason: string) => {
      if (advancedGenRef.current === playGenRef.current) return;
      if (!isPlayingRef.current) return;
      const q = queueRef.current;
      if (q.length === 0) return;
      advancedGenRef.current = playGenRef.current;
      console.log(`[PLAYER] ${reason} — advancing (${currentIndexRef.current + 1}/${q.length})`);
      nextTrackRef.current();
    };

    const playOrStop = () => {
      if (!isPlayingRef.current) return;
      // Never resume an exhausted source — that restarts the same track and blocks album advance.
      if (isMediaExhausted()) {
        requestAdvance("Resume blocked at end");
        return;
      }
      audio.play().catch((err) => {
        // Source swaps and load races reject play(); keep intending to play and let canplay retry.
        if (isAbortError(err) || swappingRef.current) return;
        if (isMediaExhausted()) {
          requestAdvance("play() failed at end");
          return;
        }
        console.warn("[PLAYER] play() rejected while intending to play:", err);
      });
    };

    const recoverFromStall = () => {
      if (audio.paused || audio.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) return;
      if (isMediaExhausted()) {
        requestAdvance("Stall at end");
        return;
      }

      const savedTime = progressRef.current;
      console.log(`[PLAYER] Recovering from stall at ${savedTime}s`);
      const onReady = () => {
        audio.removeEventListener("canplay", onReady);
        try {
          audio.currentTime = savedTime;
        } catch {
          /* ignore seek errors during recovery */
        }
        playOrStop();
      };
      audio.load();
      audio.addEventListener("canplay", onReady);
    };

    const handleTimeUpdate = () => {
      if (initialProgressRef.current > 0 && audio.currentTime < 1) {
        return;
      }

      // Fallback when browsers never fire `ended` on streamed files.
      if (isPlayingRef.current && !swappingRef.current && isMediaExhausted()) {
        requestAdvance("Timeupdate at end");
        return;
      }

      if (Math.abs(audio.currentTime - progressRef.current) > 0.5) {
        setProgress(audio.currentTime);
        progressRef.current = audio.currentTime;

        const dur = mediaDurationSec();
        if ("mediaSession" in navigator && isFinite(dur)) {
          navigator.mediaSession.setPositionState({
            duration: dur,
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
      // After a successful advance, a late ended from the old source sees ended=false / new src.
      if (!isMediaExhausted() && !audio.ended) return;
      requestAdvance("Track ended");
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

      // An unplayable track should not end the album: move on to the next one instead.
      const skipOrStop = () => {
        errorRetryRef.current = 0;
        if (!isPlayingRef.current) {
          setIsPlaying(false);
          return;
        }
        console.warn(`[PLAYER] Skipping unplayable track: ${track?.title}`);
        requestAdvance(`Unplayable: ${track?.title ?? "?"}`);
      };

      if (audio.error?.code === 2 || audio.error?.code === 4) {
        if (errorRetryRef.current >= MAX_ERROR_RETRIES) {
          skipOrStop();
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
            playOrStop();
          };
          audio.load();
          audio.addEventListener("canplay", onReady);
        }, 2000);
      } else {
        skipOrStop();
      }
    };

    const handlePlay = () => {
      errorRetryRef.current = 0;
      isPlayingRef.current = true;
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
      if (suppressPauseSyncRef.current || swappingRef.current) return;

      // Browsers often fire pause at EOF before (or instead of) ended. Advancing here is required;
      // calling play() on an exhausted source restarts the same track and skips the rest of the album.
      if (isPlayingRef.current && isMediaExhausted()) {
        requestAdvance(audio.ended ? "Paused at ended" : "Paused near end");
        return;
      }

      // Ignore spurious pauses (e.g. volume slider / source swap) while playback is intended.
      if (isPlayingRef.current) {
        playOrStop();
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
      endSwapGuard();
      setIsTransitioning(false);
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
        playOrStop();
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
      endSwapGuard();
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
  }, [endSwapGuard]);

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
          const idx = parsed.currentIndex ?? 0;
          const track = parsed.queue[idx] || null;
          // Sync refs immediately so an early next/ended cannot see an empty queue.
          queueRef.current = parsed.queue;
          currentIndexRef.current = idx;
          currentTrackRef.current = track;
          contextRef.current = parsed.context || null;
          isLoopingRef.current = !!parsed.isLooping;
          setQueue(parsed.queue);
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

    const fullUrl = streamUrlFor(currentTrack.id);
    let srcJustChanged = false;

    if (audio.src !== fullUrl) {
      console.log(`[PLAYER] Changing track to: ${currentTrack.title} (${currentTrack.id})`);
      beginSwapGuard();
      audio.pause();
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

      let cancelled = false;

      const executePlay = () => {
        if (cancelled) return;
        if (currentTrack.id !== intendedTrackIdRef.current) {
          console.log(`[PLAYER] Play aborted: track ${currentTrack.id} is no longer intended`);
          return;
        }
        if (!isPlayingRef.current) return;

        audio.play().then(() => {
          if (cancelled) return;
          console.log(`[PLAYER] Play success: ${currentTrack.title}`);
          setIsTransitioning(false);
        }).catch((err) => {
          if (cancelled) return;
          if (isAbortError(err) || swappingRef.current) {
            console.log("[PLAYER] Play aborted by browser (expected during rapid swaps)");
            return;
          }
          // Do not flip isPlaying off — keep intending to play; canplay/visibility will retry.
          console.warn("[PLAYER] Play failed, will retry when ready:", err);
        });
      };

      // Always listen for readiness: canplay can fire before this effect attaches after a swap.
      const onReady = () => {
        if (cancelled) return;
        console.log(`[PLAYER] Ready event received for ${currentTrack.title}`);
        executePlay();
      };
      audio.addEventListener("canplay", onReady);
      audio.addEventListener("loadeddata", onReady);

      if (audio.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        executePlay();
      }

      return () => {
        cancelled = true;
        audio.removeEventListener("canplay", onReady);
        audio.removeEventListener("loadeddata", onReady);
      };
    }

    if (!swappingRef.current) {
      suppressPauseSyncRef.current = true;
      audio.pause();
      suppressPauseSyncRef.current = false;
      setIsTransitioning(false);
    }
  }, [currentTrack, isPlaying, beginSwapGuard]);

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
