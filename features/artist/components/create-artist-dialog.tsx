"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAdmin } from "@/features/admin/context/admin-context";
import { cn } from "@/lib/utils";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";

export function CreateArtistDialog() {
  const { isAdmin } = useAdmin();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  if (!isAdmin) return null;

  const submit = async () => {
    if (!name.trim()) return;
    setLoading(true);
    try {
      const res = await fetch("/api/artists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });
      if (res.ok) {
        toast.success(`Artist "${name.trim()}" created`);
        setName("");
        setOpen(false);
        router.refresh();
      } else {
        const { error } = await res.json();
        toast.error(error ?? "Failed to create artist");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant="outline" size="sm" className="gap-2 rounded-full px-4 h-9 text-[10px] font-black uppercase tracking-[0.2em] bg-muted/30 border-border/20 shadow-sm transition-all hover:bg-muted/50">
            <UserPlus className="h-3.5 w-3.5" />
            New Artist
          </Button>
        }
      />
      <DialogContent className="max-w-[400px] rounded-3xl p-8 border-primary/10 shadow-2xl backdrop-blur-2xl bg-card/90">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold tracking-tight text-center mb-4 text-foreground">Create Artist</DialogTitle>
        </DialogHeader>
        <div className="space-y-6 py-4">
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Artist Name</label>
            <Input
              placeholder="e.g. Fela Kuti"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submit()}
              className="bg-muted/30 border-border/10 focus-visible:ring-primary/20 h-12 text-base font-semibold rounded-2xl px-5 transition-all"
              autoFocus
            />
          </div>
        </div>
        <DialogFooter className="mt-4">
          <Button 
            onClick={submit} 
            disabled={!name.trim() || loading}
            className="w-full rounded-full h-12 text-[11px] font-black uppercase tracking-[0.2em] shadow-lg shadow-primary/20"
          >
            {loading ? "Creating..." : "Create Artist"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
