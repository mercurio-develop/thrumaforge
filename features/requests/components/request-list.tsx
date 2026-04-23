"use client";

import { Music, ClipboardList, ChevronUp, Check, X, Trash2 } from "lucide-react";
import type { AlbumRequest } from "@/lib/types";
import { cn } from "@/lib/utils";
import { toggleVote, updateRequestStatus, deleteRequest } from "@/features/requests/actions/create-request";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAdmin } from "@/features/admin/context/admin-context";

export function RequestList({ requests }: { requests: AlbumRequest[] }) {
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const { isAdmin } = useAdmin();
  const router = useRouter();

  if (requests.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3 opacity-40">
        <ClipboardList className="h-8 w-8 text-muted-foreground" />
        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground">
          No pending requests.
        </p>
      </div>
    );
  }

  async function handleAction(id: number, action: () => Promise<void>) {
    if (loadingId !== null) return;
    setLoadingId(id);
    try {
      await action();
      router.refresh();
    } finally {
      setLoadingId(null);
    }
  }

  return (
    <div className="space-y-2">
      {requests.map((req, i) => (
        <div
          key={req.id}
          className={cn(
            "group flex items-center gap-4 p-4 rounded-2xl border transition-all",
            i === 0
              ? "bg-primary/5 border-primary/20"
              : "bg-muted/10 border-primary/5"
          )}
        >
          {/* Vote button */}
          <button
            onClick={() => handleAction(req.id, () => toggleVote(req.id))}
            disabled={loadingId !== null}
            className={cn(
              "flex flex-col items-center gap-0.5 min-w-[44px] py-2 rounded-xl border transition-all",
              req.has_voted
                ? "bg-primary border-primary text-primary-foreground shadow-lg shadow-primary/20"
                : "bg-muted/20 border-primary/5 text-muted-foreground hover:border-primary/20 hover:bg-primary/5"
            )}
          >
            <ChevronUp className={cn("h-4 w-4 transition-transform", req.has_voted && "scale-110")} />
            <span className="text-sm font-black tabular-nums">{req.votes ?? 0}</span>
          </button>

          {/* Content */}
          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex items-center gap-2">
              <span className={cn(
                "inline-flex items-center gap-1 text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-md",
                req.type === "album"
                  ? "bg-primary/10 text-primary/70"
                  : "bg-secondary/10 text-secondary-foreground/60"
              )}>
                <Music className="h-2.5 w-2.5" />
                {req.type}
              </span>
              {i === 0 && (
                <span className="text-[8px] font-black uppercase tracking-widest text-primary/50 px-1.5 py-0.5 rounded-md bg-primary/5">
                  top request
                </span>
              )}
            </div>
            <p className="font-bold text-sm truncate leading-tight">{req.title}</p>
            {req.artist_name && (
              <p className="text-[10px] text-muted-foreground truncate">{req.artist_name}</p>
            )}
            <p className="text-[8px] font-black uppercase tracking-widest text-muted-foreground/40 mt-1 flex items-center gap-1">
              By {req.username}
            </p>
          </div>

          {/* Admin actions */}
          {isAdmin && (
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={() => handleAction(req.id, () => updateRequestStatus(req.id, "manifested"))}
                className="h-8 w-8 rounded-lg flex items-center justify-center bg-green-500/10 text-green-500 hover:bg-green-500 hover:text-white transition-all"
                title="Mark as Manifested (Added)"
              >
                <Check className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => handleAction(req.id, () => updateRequestStatus(req.id, "rejected"))}
                className="h-8 w-8 rounded-lg flex items-center justify-center bg-amber-500/10 text-amber-500 hover:bg-amber-500 hover:text-white transition-all"
                title="Mark as Rejected"
              >
                <X className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => handleAction(req.id, () => deleteRequest(req.id))}
                className="h-8 w-8 rounded-lg flex items-center justify-center bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-all"
                title="Delete Request"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
