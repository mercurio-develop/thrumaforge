"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Plus, Search, Music, Disc, Loader2, PlusCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import { useAdmin } from "@/features/admin/context/admin-context";
import { cn } from "@/lib/utils";
import type { Album } from "@/lib/types";
import { updateAlbumAction } from "@/features/album/actions/update-album";

interface AddAlbumDialogProps {
  artistId: number;
}

export function AddAlbumDialog({ artistId }: AddAlbumDialogProps) {
  const { isAdmin } = useAdmin();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<Album[]>([]);
  const [mode, setMode] = useState<"search" | "create">("search");

  const [newTitle, setNewTitle] = useState("");
  const [newYear, setNewYear] = useState("");
  const [newGenre, setNewGenre] = useState("");

  useEffect(() => {
    if (!open || mode !== "search") return;

    let active = true;

    const handler = setTimeout(async () => {
      if (!search.trim()) {
        setResults([]);
        return;
      }
      setSearching(true);
      try {
        const res = await fetch(`/api/albums?q=${encodeURIComponent(search)}&limit=50`);
        if (res.ok && active) {
          const data = await res.json();
          setResults(data.albums.filter((a: Album) => a.artist_id !== artistId));
        }
      } catch (e) {
        if (active) console.error(e);
      } finally {
        if (active) setSearching(false);
      }
    }, 300);

    return () => {
      active = false;
      clearTimeout(handler);
    };
  }, [search, open, mode, artistId]);

  if (!isAdmin) return null;

  const handleAssign = async (albumId: number, albumTitle: string) => {
    setLoading(true);
    try {
      const res = await updateAlbumAction(albumId, { artist_id: artistId });
      if (res.success) {
        toast.success(`"${albumTitle}" added to artist`);
        setOpen(false);
        router.refresh();
      } else {
        toast.error(res.error ?? "Failed to add album");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!newTitle.trim()) return;
    setLoading(true);
    try {
      const res = await fetch("/api/albums", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle.trim(),
          artist_id: artistId,
          year: newYear ? parseInt(newYear, 10) : undefined,
          genre: newGenre.trim() || undefined,
        }),
      });
      if (res.ok) {
        toast.success(`Album "${newTitle.trim()}" created`);
        setOpen(false);
        router.refresh();
      } else {
        const { error } = await res.json();
        toast.error(error ?? "Failed to create album");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(val) => {
      setOpen(val);
      if (!val) {
        setSearch("");
        setMode("search");
        setNewTitle("");
        setNewYear("");
        setNewGenre("");
      }
    }}>
      <DialogTrigger
        render={
          <Button variant="outline" size="sm" className="gap-2 rounded-full px-4 h-9 text-[10px] font-black uppercase tracking-[0.2em] bg-muted/30 border-border/20 shadow-sm transition-all hover:bg-muted/50">
            <Plus className="h-3.5 w-3.5" />
            Add Album
          </Button>
        }
      />
      <DialogContent className="max-w-[450px] rounded-3xl p-0 border-primary/10 shadow-2xl backdrop-blur-2xl bg-card/90 overflow-hidden">
        <DialogHeader className="p-8 pb-4">
          <div className="flex flex-col gap-6">
            <DialogTitle className="text-xl font-bold tracking-tight text-center uppercase italic text-foreground">Album Management</DialogTitle>
            <div className="flex bg-muted/40 rounded-full p-1 border border-border/10 self-center">
              <button
                onClick={() => setMode("search")}
                className={cn(
                  "px-6 py-2 text-[9px] font-black uppercase tracking-widest rounded-full transition-all",
                  mode === "search" ? "bg-primary text-primary-foreground shadow-lg" : "text-muted-foreground hover:text-foreground"
                )}
              >
                Search Existing
              </button>
              <button
                onClick={() => setMode("create")}
                className={cn(
                  "px-6 py-2 text-[9px] font-black uppercase tracking-widest rounded-full transition-all",
                  mode === "create" ? "bg-primary text-primary-foreground shadow-lg" : "text-muted-foreground hover:text-foreground"
                )}
              >
                Manual Entry
              </button>
            </div>
          </div>
        </DialogHeader>

        <div className="flex flex-col">
          {mode === "search" ? (
            <>
              <div className="px-8 py-4 border-b border-border/10">
                <div className="relative group">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                  <Input
                    placeholder="Type to search albums, e.g. 'The Beatles'..."
                    className="pl-11 bg-muted/30 border-border/10 focus-visible:ring-primary/20 h-11 text-sm font-semibold rounded-2xl px-5 transition-all"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    autoFocus
                  />
                </div>
              </div>
              <div className="max-h-[350px] overflow-y-auto bg-muted/5 min-h-[300px] scrollbar-thin">
                {searching ? (
                  <div className="flex flex-col items-center justify-center py-24 gap-4 text-muted-foreground">
                    <Loader2 className="h-8 w-8 animate-spin text-primary/40" />
                    <p className="text-[10px] font-black uppercase tracking-[0.2em]">Indexing Results...</p>
                  </div>
                ) : results.length > 0 ? (
                  <div className="flex flex-col py-2 px-4 gap-1 text-foreground">
                    {results.map((album) => (
                      <button
                        key={album.id}
                        disabled={loading}
                        onClick={() => handleAssign(album.id, album.title)}
                        className="flex items-center gap-4 px-4 py-3 rounded-2xl hover:bg-primary/5 text-left transition-all group disabled:opacity-50"
                      >
                        <div className="h-12 w-12 shrink-0 rounded-xl bg-zinc-900 flex items-center justify-center overflow-hidden border border-white/5 shadow-lg group-hover:scale-105 transition-transform relative">
                          {album.cover_path ? (
                            <Image 
                              src={`/api/cover/${album.id}`} 
                              alt="" 
                              fill
                              sizes="48px"
                              quality={60}
                              className="object-cover" 
                            />
                          ) : (
                            <Disc className="h-6 w-6 text-primary opacity-30 relative z-10" />
                          )}
                        </div>
                        <div className="flex flex-col min-w-0 flex-1">
                          <span className="font-bold text-sm tracking-tight truncate">{album.title}</span>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest truncate">
                              {album.artist_name}
                            </span>
                            {album.year && (
                              <>
                                <span className="h-1 w-1 rounded-full bg-border" />
                                <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest opacity-60">
                                  {album.year}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                        <PlusCircle className="h-5 w-5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                      </button>
                    ))}
                  </div>
                ) : search.trim() ? (
                  <div className="flex flex-col items-center justify-center py-24 gap-4 text-muted-foreground px-8 text-center">
                    <div className="h-16 w-16 rounded-full bg-muted/40 flex items-center justify-center border border-dashed border-border/20">
                       <Music className="h-8 w-8 opacity-10" />
                    </div>
                    <div className="space-y-1 text-foreground">
                      <p className="text-[10px] font-black uppercase tracking-[0.2em]">No matches found</p>
                      <p className="text-[9px] font-medium opacity-40">Try a different search term or use manual entry.</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-24 gap-4 text-muted-foreground px-8 text-center text-foreground">
                    <div className="h-16 w-16 rounded-full bg-muted/40 flex items-center justify-center border border-border/10">
                       <Search className="h-8 w-8 opacity-10" />
                    </div>
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60 uppercase tracking-[0.2em]">Ready to Search</p>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="p-8 space-y-6 text-foreground">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Album Title</label>
                <Input
                  placeholder="e.g. Discovery"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="bg-muted/30 border-border/10 focus-visible:ring-primary/20 h-12 text-base font-semibold rounded-2xl px-5 transition-all"
                  autoFocus
                />
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Year</label>
                  <Input
                    type="number"
                    placeholder="2001"
                    value={newYear}
                    onChange={(e) => setNewYear(e.target.value)}
                    className="bg-muted/30 border-border/10 focus-visible:ring-primary/20 h-12 text-sm font-semibold rounded-2xl px-5 transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Genre</label>
                  <Input
                    placeholder="Electronic"
                    value={newGenre}
                    onChange={(e) => setNewGenre(e.target.value)}
                    className="bg-muted/30 border-border/10 focus-visible:ring-primary/20 h-12 text-sm font-semibold rounded-2xl px-5 transition-all"
                  />
                </div>
              </div>
              <div className="pt-6 flex flex-col gap-3">
                <Button 
                  onClick={handleCreate} 
                  disabled={loading || !newTitle.trim()}
                  className="w-full h-14 rounded-full text-[11px] font-black uppercase tracking-[0.2em] shadow-lg shadow-primary/20"
                >
                  {loading ? "Processing..." : "Create Album"}
                </Button>
                <Button 
                  variant="ghost" 
                  onClick={() => setMode("search")}
                  className="w-full h-10 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground"
                >
                  Go Back
                </Button>
              </div>
            </div>
          )}
        </div>

        {mode === "search" && (
          <DialogFooter className="p-6 bg-muted/10 border-t border-border/5">
            <Button variant="ghost" className="w-full rounded-full h-10 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground" onClick={() => setOpen(false)}>
              Close Window
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
