"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Music2 } from "lucide-react";
import { toast } from "sonner";
import type { Album } from "@/lib/types";
import type { ArtistSummary } from "@/features/artist/queries/get-artists";
import { AlbumCard } from "@/features/album/components/album-card";
import { RenameDialog } from "@/components/rename-dialog";
import { DeleteDialog } from "@/components/delete-dialog";
import { useAdmin } from "@/features/admin/context/admin-context";
import { artistPath } from "@/paths";
import { useIsDesktop } from "@/lib/hooks/use-is-desktop";
import { cn } from "@/lib/utils";

interface DraggableAlbumGridProps {
  albums: Album[];
  allArtists: ArtistSummary[];
  currentArtistId: number;
}

export function DraggableAlbumGrid({ albums, allArtists, currentArtistId }: DraggableAlbumGridProps) {
  const router = useRouter();
  const { isAdmin } = useAdmin();
  const isDesktop = useIsDesktop();
  const [dragging, setDragging] = useState<Album | null>(null);
  const [dropTarget, setDropTarget] = useState<number | null>(null);
  const dragRef = useRef<Album | null>(null);

  // Ensure allArtists is an array to prevent crashes
  const artists = Array.isArray(allArtists) ? allArtists : [];
  const otherArtists = artists.filter((a) => a.id !== currentArtistId);

  const handleDragStart = (e: React.DragEvent, album: Album) => {
    dragRef.current = album;
    setDragging(album);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragEnd = () => {
    setDragging(null);
    setDropTarget(null);
    dragRef.current = null;
  };

  const handleDrop = async (targetArtistId: number) => {
    const album = dragRef.current;
    if (!album) return;
    setDragging(null);
    setDropTarget(null);
    dragRef.current = null;

    const target = allArtists.find((a) => a.id === targetArtistId);
    const res = await fetch(`/api/albums/${album.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ artist_id: targetArtistId }),
    });

    if (res.ok) {
      toast.success(`"${album.title}" moved to ${target?.name ?? "artist"}`);
      router.push(artistPath(targetArtistId));
    } else {
      const { error } = await res.json().catch(() => ({}));
      toast.error(error ?? "Failed to move album");
    }
  };

  if (albums.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-muted-foreground gap-2">
        <p className="text-lg font-medium">No albums</p>
        <p className="text-sm">Drag albums here from other artist pages.</p>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
        {albums.map((album) => (
          <div key={album.id} className="group/album relative">
            {/* Action buttons — top-left overlay */}
            {isAdmin && (
              <div className={cn(
                "absolute top-1 left-1 z-10 flex items-center transition-opacity",
                isDesktop ? "opacity-0 group-hover/album:opacity-100" : "opacity-100"
              )}>
                <RenameDialog
                  label="Album"
                  currentName={album.title}
                  apiPath={`/api/albums/${album.id}`}
                />
                <DeleteDialog
                  label="Album"
                  itemName={album.title}
                  apiPath={`/api/albums/${album.id}`}
                />
              </div>
            )}

            {/* Drag handle wrapper — only draggable in admin mode */}
            <div
              draggable={isAdmin}
              onDragStart={isAdmin ? (e) => handleDragStart(e, album) : undefined}
              onDragEnd={isAdmin ? handleDragEnd : undefined}
              className={`transition-opacity ${isAdmin ? "cursor-grab active:cursor-grabbing" : ""} ${
                dragging?.id === album.id ? "opacity-30" : ""
              }`}
            >
              <AlbumCard album={album} />
            </div>
          </div>
        ))}
      </div>

      {/* Drop zone panel — appears at bottom while dragging */}
      {dragging && otherArtists.length > 0 && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 bg-card border rounded-xl shadow-2xl p-4 w-[90vw] max-w-2xl animate-in slide-in-from-bottom-4 duration-200">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-3 text-center">
            Drop "{dragging.title}" onto an artist
          </p>
          <div className="flex gap-3 overflow-x-auto pb-1">
            {otherArtists.map((artist) => (
              <div
                key={artist.id}
                onDragOver={(e) => { e.preventDefault(); setDropTarget(artist.id); }}
                onDragLeave={() => setDropTarget(null)}
                onDrop={() => handleDrop(artist.id)}
                className={`flex-shrink-0 flex flex-col items-center gap-1.5 p-3 rounded-lg border-2 transition-colors min-w-[90px] select-none ${
                  dropTarget === artist.id
                    ? "border-primary bg-primary/10"
                    : "border-transparent bg-muted/50 hover:bg-muted"
                }`}
              >
                <div className="h-12 w-12 rounded-md overflow-hidden bg-muted flex items-center justify-center">
                  {artist.thumbnail_path ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`/api/artists/${artist.id}/thumbnail`}
                      alt={artist.name}
                      className="object-cover w-full h-full"
                    />
                  ) : artist.cover_path && !artist.cover_path.includes("/") && !artist.cover_path.includes("\\") ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`/covers/${artist.cover_path}`}
                      alt={artist.name}
                      className="object-cover w-full h-full"
                    />
                  ) : artist.cover_album_id && artist.cover_path ? (
                    // Fallback to API only if we have reason to believe a cover exists
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`/api/cover/${artist.cover_album_id}`}
                      alt={artist.name}
                      className="object-cover w-full h-full"
                    />
                  ) : (
                    <Music2 className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>
                <p className="text-xs font-medium text-center line-clamp-2 max-w-[80px]">
                  {artist.name}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
