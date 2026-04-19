"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus } from "lucide-react";
// DialogTrigger in this project's shadcn version doesn't support asChild
import { createRequest } from "@/features/requests/actions/create-request";
import { useRouter } from "next/navigation";

export function CreateRequestDialog() {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<"album" | "artist">("album");
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setLoading(true);
    try {
      await createRequest(type, title.trim(), type === "album" ? artist.trim() || null : null);
      setOpen(false);
      setTitle("");
      setArtist("");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full text-[10px] font-black uppercase tracking-wider bg-primary text-primary-foreground shadow hover:bg-primary/90 transition-colors">
        <Plus className="h-3.5 w-3.5" /> Request
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-sm font-black uppercase tracking-widest">New Request</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="flex gap-2">
            {(["album", "artist"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={`flex-1 h-9 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-all ${
                  type === t
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-muted/20 border-primary/10 text-muted-foreground hover:border-primary/30"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <Input
            placeholder={type === "album" ? "Album title" : "Artist name"}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            autoFocus
            className="bg-muted/30 border-primary/10 rounded-xl"
          />
          {type === "album" && (
            <Input
              placeholder="Artist (optional)"
              value={artist}
              onChange={(e) => setArtist(e.target.value)}
              className="bg-muted/30 border-primary/10 rounded-xl"
            />
          )}
          <Button
            type="submit"
            className="w-full rounded-full text-[10px] font-black uppercase tracking-wider"
            disabled={loading || !title.trim()}
          >
            {loading ? "Requesting..." : "Submit Request"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
