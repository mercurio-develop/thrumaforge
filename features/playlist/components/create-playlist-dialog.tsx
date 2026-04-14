"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ListPlus, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createPlaylist } from "../actions/create-playlist";
import { cn } from "@/lib/utils";

export function CreatePlaylistDialog() {
  const [name, setName] = useState("");
  const [coverPath, setCoverPath] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleCreate = async () => {
    if (!name.trim()) {
      toast.error("Please enter a playlist name");
      return;
    }
    setLoading(true);
    try {
      const res = await createPlaylist(name, coverPath);
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success(`Playlist "${name}" created`);
        setName("");
        setCoverPath("");
        setOpen(false);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button className="gap-2 rounded-full h-11 px-6 text-[10px] font-black uppercase tracking-[0.2em] shadow-xl shadow-primary/20 transition-all hover:scale-[1.05] active:scale-[0.95]">
            <ListPlus className="h-4 w-4" />
            Create Playlist
          </Button>
        }
      />
      <DialogContent className="max-w-[420px] rounded-3xl p-8 border-primary/10 shadow-2xl backdrop-blur-2xl bg-card/90 text-foreground">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold tracking-tight text-center mb-8 uppercase italic">New Collection</DialogTitle>
        </DialogHeader>
        <div className="space-y-8">
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Playlist Name</label>
            <div className="relative">
              <Input
                className="bg-muted/30 border-border/10 focus-visible:ring-primary/20 h-12 text-base font-semibold rounded-2xl px-5 transition-all"
                placeholder="e.g. Late Night Vibes"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCreate()}
              />
            </div>
          </div>
          
          <div className="space-y-2">
            <div className="flex items-center justify-between ml-1">
              <label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Cover URL</label>
              <span className="text-[9px] font-black uppercase tracking-[0.1em] text-muted-foreground/40 italic">Optional</span>
            </div>
            <div className="relative group">
              <Input
                className="bg-muted/30 border-border/10 focus-visible:ring-primary/20 h-12 text-sm font-semibold rounded-2xl px-5 transition-all pr-12"
                placeholder="https://images.unsplash.com/..."
                value={coverPath}
                onChange={(e) => setCoverPath(e.target.value)}
              />
              <ImageIcon className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/30 group-focus-within:text-primary transition-colors" />
            </div>
          </div>
        </div>
        <DialogFooter className="mt-10">
          <Button 
            onClick={handleCreate} 
            disabled={loading || !name.trim()} 
            className="w-full h-14 rounded-full text-[11px] font-black uppercase tracking-[0.2em] shadow-lg shadow-primary/20"
          >
            {loading ? "Creating Collection..." : "Create Collection"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
