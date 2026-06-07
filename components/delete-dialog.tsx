"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { useAdmin } from "@/features/admin/context/admin-context";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogTrigger, DialogFooter, DialogDescription
} from "@/components/ui/dialog";

interface DeleteDialogProps {
  label: string;
  itemName: string;
  apiPath?: string;
  action?: () => Promise<{ success?: boolean; error?: string } | { ok?: boolean; error?: string } | void>;
  redirectPath?: string;
  triggerClassName?: string;
  variant?: "ghost" | "outline" | "destructive" | "secondary";
  size?: "default" | "sm" | "icon-sm";
  showLabel?: boolean;
}

export function DeleteDialog({ 
  label, 
  itemName, 
  apiPath, 
  action,
  redirectPath, 
  triggerClassName,
  variant = "ghost",
  size = "icon-sm",
  showLabel = false
}: DeleteDialogProps) {
  const { isAdmin } = useAdmin();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  if (!isAdmin) return null;

  const handleDelete = async () => {
    setLoading(true);
    try {
      if (action) {
        const res = await action();
        const success = res && ('success' in res ? res.success : 'ok' in res ? res.ok : true);
        const error = res && 'error' in res ? res.error : undefined;
        
        if (success) {
          toast.success(`${label} deleted`);
          setOpen(false);
          if (redirectPath) {
            router.push(redirectPath);
          } else {
            router.refresh();
          }
        } else {
          toast.error(error ?? `Failed to delete ${label.toLowerCase()}`);
        }
      } else if (apiPath) {
        const res = await fetch(apiPath, {
          method: "DELETE",
        });
        if (res.ok) {
          toast.success(`${label} deleted`);
          setOpen(false);
          if (redirectPath) {
            router.push(redirectPath);
          } else {
            router.refresh();
          }
        } else {
          const { error } = await res.json().catch(() => ({}));
          toast.error(error ?? `Failed to delete ${label.toLowerCase()}`);
        }
      }
    } catch (err) {
      toast.error("An error occurred during deletion");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button 
            variant={variant} 
            size={size} 
            className={cn(
              "text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-full transition-all",
              triggerClassName
            )}
          >
            <Trash2 className={cn("h-4 w-4", showLabel && "mr-2")} />
            {showLabel && `Delete ${label}`}
            <span className="sr-only">Delete {label}</span>
          </Button>
        }
      />
      <DialogContent className="max-w-[400px] rounded-3xl p-8 border-destructive/10 shadow-2xl backdrop-blur-2xl bg-card/90">
        <DialogHeader>
          <div className="flex flex-col items-center gap-4 mb-4">
            <div className="h-12 w-12 rounded-full bg-destructive/10 flex items-center justify-center border border-destructive/20">
              <AlertTriangle className="h-6 w-6 text-destructive" />
            </div>
            <DialogTitle className="text-xl font-bold tracking-tight text-foreground">Delete {label}?</DialogTitle>
          </div>
          <DialogDescription className="text-sm text-center text-muted-foreground leading-relaxed">
            Are you sure you want to delete <span className="font-bold text-foreground">"{itemName}"</span>?
            <br />
            <span className="text-[10px] uppercase font-black tracking-widest text-destructive mt-2 block opacity-70">This action cannot be undone.</span>
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="mt-8 flex flex-col gap-3 sm:flex-col">
          <Button 
            variant="destructive" 
            onClick={handleDelete} 
            disabled={loading}
            className="w-full rounded-full h-12 text-[11px] font-black uppercase tracking-[0.2em] shadow-lg shadow-destructive/20"
          >
            {loading ? "Deleting..." : `Confirm Deletion`}
          </Button>
          <Button 
            variant="ghost" 
            onClick={() => setOpen(false)} 
            disabled={loading}
            className="w-full rounded-full h-10 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground"
          >
            Cancel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
