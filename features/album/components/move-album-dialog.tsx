"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRightLeft, Plus, Search, Check, User } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import { useAdmin } from "@/features/admin/context/admin-context";
import { artistPath } from "@/paths";
import { cn } from "@/lib/utils";
import type { ArtistSummary } from "@/features/artist/queries/get-artists";

interface MoveAlbumDialogProps {
  albumId: number;
  currentArtistId: number;
  allArtists: ArtistSummary[];
}

export function MoveAlbumDialog({ albumId, currentArtistId, allArtists }: MoveAlbumDialogProps) {
  const { isAdmin } = useAdmin();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  if (!isAdmin) return null;

  const artists = Array.isArray(allArtists) ? allArtists : [];

  const filteredArtists = artists.filter(a => 
    a.name.toLowerCase().includes(search.toLowerCase())
  );

  const exactMatch = artists.find(a => 
    a.name.toLowerCase() === search.toLowerCase().trim()
  );

  const handleMove = async (targetArtistId: number, artistName: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/albums/${albumId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ artist_id: targetArtistId }),
      });

      if (res.ok) {
        toast.success(`Moved to ${artistName}`);
        setOpen(false);
        router.push(artistPath(targetArtistId));
      } else {
        const { error } = await res.json();
        toast.error(error ?? "Failed to move album");
      }
    } catch (err) {
      toast.error("An error occurred while moving the album");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAndMove = async () => {
    if (!search.trim()) return;
    setLoading(true);
    try {
      // 1. Create artist
      const artistRes = await fetch("/api/artists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: search.trim() }),
      });

      if (!artistRes.ok) {
        const { error } = await artistRes.json();
        throw new Error(error ?? "Failed to create artist");
      }

      const newArtist = await artistRes.json();
      
      // 2. Move album
      const moveRes = await fetch(`/api/albums/${albumId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ artist_id: newArtist.id }),
      });

      if (moveRes.ok) {
        toast.success(`Artist "${search.trim()}" created and album moved`);
        setOpen(false);
        router.push(artistPath(newArtist.id));
      } else {
        const { error } = await moveRes.json();
        throw new Error(error ?? "Failed to move album after creation");
      }
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(val) => {
      setOpen(val);
      if (!val) setSearch("");
    }}>
      <DialogTrigger
        className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-1.5")}
      >
        <ArrowRightLeft className="h-4 w-4" />
        Move to Artist
      </DialogTrigger>
      <DialogContent className="sm:max-w-md p-0 overflow-hidden gap-0">
        <DialogHeader className="p-4 pb-2">
          <DialogTitle>Move Album to Artist</DialogTitle>
        </DialogHeader>
        
        <div className="px-4 pb-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search artists..."
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              autoFocus
            />
          </div>
        </div>

        <div className="max-h-[300px] overflow-y-auto border-y bg-muted/5">
          {filteredArtists.length > 0 ? (
            <div className="flex flex-col py-1">
              {filteredArtists.map((artist) => (
                <button
                  key={artist.id}
                  disabled={loading || artist.id === currentArtistId}
                  onClick={() => handleMove(artist.id, artist.name)}
                  className="flex items-center justify-between px-4 py-2.5 text-sm hover:bg-accent hover:text-accent-foreground text-left transition-colors disabled:opacity-50"
                >
                  <div className="flex items-center gap-2 truncate">
                    <User className="h-4 w-4 text-muted-foreground shrink-0" />
                    <span className="truncate">{artist.name}</span>
                  </div>
                  {artist.id === currentArtistId && (
                    <Check className="h-4 w-4 text-primary shrink-0" />
                  )}
                </button>
              ))}
            </div>
          ) : (
            <div className="py-6 text-center text-sm text-muted-foreground">
              No existing artists found matching "{search}"
            </div>
          )}
        </div>

        {search.trim() && !exactMatch && (
          <div className="p-1 border-t bg-muted/20">
            <button
              onClick={handleCreateAndMove}
              disabled={loading}
              className="flex items-center gap-2 w-full px-3 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground rounded-sm text-left transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>Create new artist "{search.trim()}"</span>
            </button>
          </div>
        )}

        <div className="p-4 flex justify-end">
          <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
            Cancel
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
