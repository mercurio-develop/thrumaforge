"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Music, User as UserIcon, Wand2 } from "lucide-react";
import { createRequest } from "../actions/create-request";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export function CreateRequestDialog() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState("");
  const [artistName, setArtistName] = useState("");
  const [type, setType] = useState<'album' | 'artist'>('album');

  const handleSubmit = async () => {
    if (!title) return;
    
    setLoading(true);
    try {
      await createRequest(type, title, artistName || null);
      toast.success("The whisper has been echoed into the archives.");
      setOpen(false);
      setTitle("");
      setArtistName("");
    } catch (error) {
      toast.error("Failed to utter the wish.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button className="h-12 px-6 rounded-2xl shadow-xl shadow-primary/20 flex items-center gap-3 group" />
        }
      >
        <Plus className="h-5 w-5 group-hover:rotate-90 transition-transform" />
        <span className="font-black uppercase tracking-widest text-xs">Utter a Wish</span>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px] border-primary/20 bg-background/95 backdrop-blur-xl">
        <DialogHeader>
          <DialogTitle className="text-2xl font-black uppercase tracking-tighter italic">Speak Your Desire</DialogTitle>
          <DialogDescription className="text-muted-foreground uppercase text-[10px] font-bold tracking-widest">
            Request an addition to the Thrumaforge library.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-6 py-6">
          <div className="flex bg-muted/30 p-1 rounded-xl border border-primary/5">
            <button
              onClick={() => setType('album')}
              className={cn(
                "flex-1 py-2 px-3 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all",
                type === 'album' ? "bg-primary text-primary-foreground shadow-lg" : "text-muted-foreground hover:bg-primary/5"
              )}
            >
              Album
            </button>
            <button
              onClick={() => setType('artist')}
              className={cn(
                "flex-1 py-2 px-3 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all",
                type === 'artist' ? "bg-primary text-primary-foreground shadow-lg" : "text-muted-foreground hover:bg-primary/5"
              )}
            >
              Artist
            </button>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
              {type === 'album' ? 'Album Title' : 'Artist Name'}
            </label>
            <div className="relative">
              <Input
                placeholder={type === 'album' ? "e.g. In Rainbows" : "e.g. Radiohead"}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="bg-muted/30 border-primary/10 h-11 text-base font-bold pl-10"
              />
              <Music className="absolute left-3 top-3 h-5 w-5 text-muted-foreground/30" />
            </div>
          </div>

          {type === 'album' && (
            <div className="flex flex-col gap-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Artist (Optional)</label>
              <div className="relative">
                <Input
                  placeholder="e.g. Radiohead"
                  value={artistName}
                  onChange={(e) => setArtistName(e.target.value)}
                  className="bg-muted/30 border-primary/10 h-11 text-base font-bold pl-10"
                />
                <UserIcon className="absolute left-3 top-3 h-5 w-5 text-muted-foreground/30" />
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            onClick={handleSubmit}
            disabled={!title || loading}
            className="w-full h-12 text-sm font-black uppercase tracking-widest shadow-xl shadow-primary/20 gap-2"
          >
            <Wand2 className="h-4 w-4" />
            {loading ? "Manifesting..." : "Send Whisper"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
