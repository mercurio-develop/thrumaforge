"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Loader2 } from "lucide-react";
import { ArtistCard } from "./artist-card";
import { RenameDialog } from "@/components/rename-dialog";
import { VerticalAlphabetIndex } from "./vertical-alphabet-index";
import { ArtistFilters } from "./artist-filters";
import { useAdmin } from "@/features/admin/context/admin-context";
import { useIsDesktop } from "@/lib/hooks/use-is-desktop";
import { cn } from "@/lib/utils";
import { useQueryState } from "nuqs";
import type { ArtistSummary } from "../queries/get-artists";
import { getScrollCache, setScrollCache } from "../lib/scroll-cache";

interface InfiniteArtistGridProps {
  initialArtists: ArtistSummary[];
  total: number;
  query?: string;
  format?: string;
  sort?: string;
  genre?: string;
  availableLetters: string[];
  availableGenres: string[];
}

export function InfiniteArtistGrid({ 
  initialArtists, 
  total,
  query, 
  format, 
  sort, 
  genre, 
  availableLetters,
  availableGenres 
}: InfiniteArtistGridProps) {
  const { isAdmin } = useAdmin();
  const [activeLetter] = useQueryState("letter", { shallow: false });
  const filterKey = `${query || ""}-${format || ""}-${sort || "name_asc"}-${genre || ""}-${activeLetter || ""}`;
  
  const [artists, setArtists] = useState<ArtistSummary[]>(initialArtists);
  const [offset, setOffset] = useState(initialArtists.length);
  const [hasMore, setHasMore] = useState(initialArtists.length >= 50);
  const [loading, setLoading] = useState(false);
  const observerTarget = useRef<HTMLDivElement>(null);
  const isDesktop = useIsDesktop();
  
  // Track scroll position synchronously without triggering re-renders
  const currentScrollY = useRef(0);
  const mountedRef = useRef(false);

  // 1. Restore scroll & data on mount
  useEffect(() => {
    mountedRef.current = true;
    currentScrollY.current = window.scrollY;
    
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }

    const cache = getScrollCache();
    if (cache && cache.filters === filterKey) {
      // Rehydrate data if we had scrolled and loaded more
      if (cache.artists.length > initialArtists.length) {
        setArtists(cache.artists);
        setOffset(cache.offset);
        setHasMore(cache.artists.length < total);
      }
      
      // Force scroll restoration
      if (cache.scrollY > 0) {
        // Double delay ensures React has fully painted the new list items
        requestAnimationFrame(() => {
          setTimeout(() => {
            window.scrollTo(0, cache.scrollY);
            currentScrollY.current = cache.scrollY;
          }, 150);
        });
      }
    }

    return () => { 
      mountedRef.current = false; 
    };
  }, [filterKey, total, initialArtists]);

  // 2. Track scroll position
  useEffect(() => {
    const handleScroll = () => {
      currentScrollY.current = window.scrollY;
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // 3. Save cache on unmount (navigation) or when data changes
  useEffect(() => {
    return () => {
      if (!mountedRef.current) return;
      // When unmounting, save the absolute latest state
      setScrollCache({
        artists,
        offset,
        scrollY: currentScrollY.current,
        filters: filterKey
      });
    };
  }, [artists, offset, filterKey]);

  // 4. Handle filter resets
  useEffect(() => {
    const cache = getScrollCache();
    // Ignore if this is just the initial mount rehydration
    if (cache && cache.filters === filterKey) return;

    // Deduplicate initial artists just in case
    const uniqueInitial = initialArtists.reduce((acc, current) => {
      if (!acc.find(a => a.id === current.id)) {
        acc.push(current);
      }
      return acc;
    }, [] as ArtistSummary[]);

    setArtists(uniqueInitial);
    setOffset(initialArtists.length);
    setHasMore(initialArtists.length >= 50);
    window.scrollTo({ top: 0, behavior: "smooth" });
    currentScrollY.current = 0;
  }, [initialArtists, filterKey]);

  const fetchMore = useCallback(async () => {
    if (loading || !hasMore) return;
    setLoading(true);

    try {
      const sp = new URLSearchParams();
      if (query) sp.set("q", query);
      if (format) sp.set("format", format);
      if (sort) sp.set("sort", sort);
      if (genre) sp.set("genre", genre);
      if (activeLetter) sp.set("startAt", activeLetter);
      
      sp.set("offset", offset.toString());
      sp.set("limit", "50");

      const res = await fetch(`/api/artists?${sp.toString()}`);
      if (res.ok) {
        const newData: ArtistSummary[] = await res.json();
        setArtists((prev) => {
          const existingIds = new Set(prev.map(a => a.id));
          const filteredNew = newData.filter(a => !existingIds.has(a.id));
          return [...prev, ...filteredNew];
        });
        setOffset((prev) => prev + newData.length);
        setHasMore(newData.length >= 50 && (offset + newData.length) < total);
      }
    } catch (e) {
      console.error("Failed to fetch artists:", e);
    } finally {
      setLoading(false);
    }
  }, [offset, hasMore, loading, query, format, sort, genre, activeLetter, total]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loading) {
          fetchMore();
        }
      },
      { threshold: 0.1, rootMargin: "400px" }
    );

    const target = observerTarget.current;
    if (target) observer.observe(target);
    return () => { if (target) observer.unobserve(target); };
  }, [fetchMore, hasMore, loading]);

  return (
    <div className="flex flex-col gap-4">
      <ArtistFilters availableGenres={availableGenres} />
      
      <VerticalAlphabetIndex availableLetters={availableLetters} />

      {total === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-muted-foreground gap-2 animate-in fade-in slide-in-from-bottom-2 duration-500">
          <p className="text-xl font-black uppercase tracking-widest opacity-20">No results found</p>
          <p className="text-[10px] font-bold uppercase tracking-widest opacity-40">Try adjusting your filters or search terms.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-4 gap-y-6 sm:gap-x-6 sm:gap-y-10">
          {artists.map((artist) => (
            <div key={artist.id} className="group/artist relative">
              {isAdmin && (
                <div className={cn(
                  "absolute top-1 left-1 z-10 flex items-center transition-opacity",
                  isDesktop ? "opacity-0 group-hover/artist:opacity-100" : "opacity-100"
                )}>
                  <RenameDialog
                    label="Artist"
                    currentName={artist.name}
                    apiPath={`/api/artists/${artist.id}`}
                  />
                </div>
              )}
              <ArtistCard artist={artist} />
            </div>
          ))}
        </div>
      )}

      {total > 0 && (
        <div ref={observerTarget} className="h-40 flex items-center justify-center">
          {loading && (
            <div className="flex flex-col items-center gap-2 text-muted-foreground animate-in fade-in duration-500">
              <Loader2 className="h-6 w-6 animate-spin text-primary/60" />
              <span className="text-[10px] font-black uppercase tracking-widest">Fetching more...</span>
            </div>
          )}
          {!hasMore && artists.length > 0 && (
            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-20 text-center w-full">
              End of library
            </p>
          )}
        </div>
      )}
    </div>
  );
}

