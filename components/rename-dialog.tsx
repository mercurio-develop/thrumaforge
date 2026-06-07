"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Pencil, AlertCircle, Save, Merge } from "lucide-react";
import { toast } from "sonner";
import { useAdmin } from "@/features/admin/context/admin-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { artistPath } from "@/paths";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogTrigger, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";

interface RenameDialogProps {
  label: string;
  currentName: string;
  apiPath?: string;
  action?: (name: string, merge: boolean) => Promise<{ success?: boolean; error?: string; targetId?: number } | { ok?: boolean; error?: string; targetId?: number } | void>;
  onSuccess?: () => void;
  triggerClassName?: string;
}

export function RenameDialog({ label, currentName, apiPath, action, onSuccess, triggerClassName }: RenameDialogProps) {
  const { isAdmin } = useAdmin();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(currentName);
  const [loading, setLoading] = useState(false);
  const [showMergeConfirm, setShowMergeConfirm] = useState(false);

  useEffect(() => { 
    if (!open) {
      setName(currentName); 
      setShowMergeConfirm(false);
    }
  }, [currentName, open]);

  if (!isAdmin) return null;

  const submit = async (merge: boolean = false) => {
    const trimmed = name.trim();
    if (!trimmed || (trimmed === currentName && !merge)) { setOpen(false); return; }
    setLoading(true);
    try {
      if (action) {
        const res = await action(trimmed, merge);
        const success = res && ('success' in res ? res.success : 'ok' in res ? res.ok : true);
        const error = res && 'error' in res ? res.error : undefined;
        const targetId = res && 'targetId' in res ? res.targetId : undefined;
        
        if (success) {
          toast.success(merge ? "Artists merged" : `${label} renamed`);
          setOpen(false);
          onSuccess?.();

          if (label === "Artist" && targetId) {
            router.push(artistPath(targetId));
          } else {
            router.refresh();
          }
        } else if (error === "CONFLICT" && label === "Artist" && !merge) {
          setShowMergeConfirm(true);
        } else {
          toast.error(error ?? "Rename failed");
        }
      } else if (apiPath) {
        const res = await fetch(apiPath, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: trimmed, merge }),
        });

        const data = await res.json().catch(() => ({}));

        if (res.ok) {
          toast.success(merge ? "Artists merged" : `${label} renamed`);
          setOpen(false);
          onSuccess?.();

          if (label === "Artist" && data.targetId) {
            router.push(artistPath(data.targetId));
          } else {
            router.refresh();
          }
        } else if (res.status === 409 && label === "Artist" && !merge) {
          setShowMergeConfirm(true);
        } else {
          toast.error(data.error ?? "Rename failed");
        }
      }
    } catch (err) {
      toast.error("An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => {
      setOpen(v);
      if (!v) setShowMergeConfirm(false);
    }}>
      <DialogTrigger
        render={
          <Button 
            variant="ghost" 
            size="sm" 
            className={cn(
              "h-8 w-8 p-0 text-muted-foreground hover:text-foreground rounded-full transition-all hover:bg-background/20 backdrop-blur-sm shadow-sm border border-transparent hover:border-white/10",
              triggerClassName
            )}
          >
            <Pencil className="h-3 w-3" />
            <span className="sr-only">Rename {label}</span>
          </Button>
        }
      />
      <DialogContent className="max-w-[400px] rounded-3xl p-8 border-primary/10 shadow-2xl backdrop-blur-2xl bg-card/90">
        {!showMergeConfirm ? (
          <>
            <DialogHeader>
              <DialogTitle className="text-xl font-bold tracking-tight text-center mb-4 text-foreground">Rename {label}</DialogTitle>
            </DialogHeader>
            <div className="space-y-6 py-2">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">New {label} Name</label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && submit()}
                  className="bg-muted/30 border-border/10 focus-visible:ring-primary/20 h-12 text-base font-semibold rounded-2xl px-5 transition-all"
                  autoFocus
                />
              </div>
            </div>
            <DialogFooter className="mt-6">
              <Button 
                onClick={() => submit()} 
                disabled={!name.trim() || loading}
                className="w-full rounded-full h-12 text-[11px] font-black uppercase tracking-[0.2em] shadow-lg shadow-primary/20 gap-2"
              >
                <Save className="h-3.5 w-3.5" />
                {loading ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <div className="flex flex-col items-center gap-4 mb-4">
                <div className="h-12 w-12 rounded-full bg-amber-500/10 flex items-center justify-center border border-amber-500/20">
                  <AlertCircle className="h-6 w-6 text-amber-500" />
                </div>
                <DialogTitle className="text-xl font-bold tracking-tight text-foreground">Merge Artists?</DialogTitle>
              </div>
              <DialogDescription className="text-sm text-center text-muted-foreground leading-relaxed">
                Artist <span className="font-bold text-foreground">"{name.trim()}"</span> already exists.
                <br />
                Merge all albums and files from <span className="italic">"{currentName}"</span> into <span className="font-bold text-foreground">"{name.trim()}"</span>?
                <br />
                <span className="text-[10px] uppercase font-black tracking-widest text-amber-600 mt-2 block opacity-70">This action cannot be undone.</span>
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="mt-8 flex flex-col gap-3 sm:flex-col">
              <Button 
                onClick={() => submit(true)} 
                disabled={loading}
                className="w-full rounded-full h-12 bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-black uppercase tracking-[0.2em] border-none shadow-lg shadow-amber-600/20 gap-2"
              >
                <Merge className="h-3.5 w-3.5" />
                {loading ? "Merging..." : "Confirm & Merge"}
              </Button>
              <Button 
                variant="ghost" 
                onClick={() => setShowMergeConfirm(false)} 
                disabled={loading}
                className="w-full rounded-full h-10 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground"
              >
                Go Back
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
