"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Loader2 } from "lucide-react";
import type { Album } from "@/lib/types";
import { AlbumCard } from "./album-card";
import { PAGE_SIZE } from "@/lib/constants";

interface AlbumGridProps {
  initialAlbums: Album[];
  total: number;
  q?: string;
  format?: string;
}

export function AlbumGrid({ initialAlbums, total, q, format }: AlbumGridProps) {
  const [albums, setAlbums] = useState<Album[]>(initialAlbums);
  const [offset, setOffset] = useState(initialAlbums.length);
  const [loading, setLoading] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const hasMore = offset < total;

  // Reset when filter changes
  useEffect(() => {
    setAlbums(initialAlbums);
    setOffset(initialAlbums.length);
  }, [initialAlbums]);

  const fetchMore = useCallback(async () => {
    if (loading || !hasMore) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(offset) });
      if (q) params.set("q", q);
      if (format) params.set("format", format);
      
      const res = await fetch(`/api/albums?${params}`);
      if (!res.ok) return;
      const data: { albums: Album[]; total: number } = await res.json();
      setAlbums((prev) => [...prev, ...data.albums]);
      setOffset((prev) => prev + data.albums.length);
    } finally {
      setLoading(false);
    }
  }, [loading, hasMore, offset, q, format]);

  // IntersectionObserver — trigger fetchMore when sentinel enters viewport
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore) return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) fetchMore(); },
      { rootMargin: "200px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [fetchMore, hasMore]);

  if (albums.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-muted-foreground gap-2">
        <p className="text-lg font-medium">No albums found</p>
        <p className="text-sm">Run music_scanner.py to populate your library.</p>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
        {albums.map((album) => (
          <AlbumCard key={album.id} album={album} />
        ))}
      </div>

      {/* Sentinel — observed for infinite scroll trigger */}
      <div ref={sentinelRef} className="h-1 mt-8" />

      {loading && (
        <div className="flex justify-center py-6">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      )}

      {!hasMore && albums.length > 0 && (
        <p className="text-center text-xs text-muted-foreground py-6">
          {total} album{total !== 1 ? "s" : ""} total
        </p>
      )}
    </>
  );
}
