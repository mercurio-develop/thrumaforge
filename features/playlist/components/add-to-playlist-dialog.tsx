"use client";

import { useState } from "react";
import { Plus, ListMusic, PlusCircle } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { Playlist } from "@/lib/types";
import { addTrackToPlaylist } from "../actions/add-track-to-playlist";
import { createPlaylist } from "../actions/create-playlist";

export function AddToPlaylistDialog({ 
  trackIds, 
  playlists: initialPlaylists,
  label
}: { 
  trackIds: number[], 
  playlists: Playlist[],
  label?: string
}) {
  const [playlists, setPlaylists] = useState<Playlist[]>(initialPlaylists);
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState<number | null>(null);

  useState(() => {
    if (initialPlaylists !== playlists) {
      setPlaylists(initialPlaylists);
    }
  });

  const handleAdd = async (playlistId: number) => {
    setLoading(playlistId);
    try {
      const results = await Promise.all(trackIds.map(id => addTrackToPlaylist(playlistId, id)));
      const errors = results.filter(r => r.error);

      if (errors.length > 0 && errors.length === trackIds.length) {
        toast.error(errors[0].error);
      } else if (errors.length > 0) {
        toast.warning(`Added ${trackIds.length - errors.length} tracks, ${errors.length} failed`);
        setOpen(false);
      } else {
        toast.success(`Added ${trackIds.length} track${trackIds.length > 1 ? "s" : ""} to playlist`);
        setOpen(false);
      }
    } finally {
      setLoading(null);
    }
  };

  const handleCreateAndAdd = async () => {
    if (!newPlaylistName.trim()) return;
    const res = await createPlaylist(newPlaylistName);
    if (res.error) {
      toast.error(res.error);
      return;
    }

    if (res.playlist) {
      setPlaylists(prev => [res.playlist!, ...prev]);
      toast.success(`Playlist "${res.playlist.name}" created.`);
      setNewPlaylistName("");
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button 
            variant="ghost" 
            size="sm" 
            className={cn(
              "rounded-full transition-all text-muted-foreground hover:text-foreground",
              label ? "gap-2 px-4 h-9 bg-muted/30 border border-border/20 text-[10px] font-black uppercase tracking-widest" : "h-8 w-8 p-0 hover:bg-muted/50"
            )}
          >
            <Plus className="h-4 w-4" />
            {label && <span>{label}</span>}
            {!label && <span className="sr-only">Add to playlist</span>}
          </Button>
        }
      />
      <DialogContent className="max-w-[400px] rounded-3xl p-8 border-primary/10 shadow-2xl backdrop-blur-2xl bg-card/90 text-foreground">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold tracking-tight text-center mb-6">Add to Playlist</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-6">
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">New Playlist</label>
            <div className="flex items-center gap-2">
              <Input
                className="bg-muted/30 border-border/10 focus-visible:ring-primary/20 h-10 text-sm font-semibold rounded-xl px-4 flex-1"
                placeholder="Name..."
                value={newPlaylistName}
                onChange={(e) => setNewPlaylistName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCreateAndAdd()}
              />
              <Button onClick={handleCreateAndAdd} size="sm" variant="secondary" className="rounded-xl h-10 px-4 text-[10px] font-black uppercase tracking-widest">
                <PlusCircle className="h-3.5 w-3.5 mr-1.5" />
                Add
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Existing</label>
            <div className="max-h-[280px] overflow-y-auto rounded-2xl border border-border/10 bg-muted/20">
              {playlists.length === 0 ? (
                <div className="p-8 text-center space-y-2 opacity-40">
                  <ListMusic className="h-8 w-8 mx-auto mb-2" />
                  <p className="text-[10px] font-black uppercase tracking-[0.2em]">No playlists yet</p>
                </div>
              ) : (
                <div className="py-2">
                  {playlists.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => handleAdd(p.id)}
                      disabled={loading !== null}
                      className="w-full text-left px-5 py-3 hover:bg-primary/5 transition-all flex items-center justify-between group disabled:opacity-50"
                    >
                      <span className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-lg bg-zinc-900 flex items-center justify-center shrink-0 border border-white/5">
                          <ListMusic className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                        </div>
                        <span className="text-sm font-bold tracking-tight">{p.name}</span>
                      </span>
                      {loading === p.id ? (
                        <div className="h-4 w-4 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                      ) : (
                        <Plus className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
