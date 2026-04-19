"use client";

import { useState } from "react";
import { ChevronUp, BookOpen, Music } from "lucide-react";
import { toggleVote } from "@/features/requests/actions/create-request";
import { useRouter } from "next/navigation";
import type { AlbumRequest } from "@/lib/types";
import { cn } from "@/lib/utils";

export function RequestList({ requests }: { requests: AlbumRequest[] }) {
  const router = useRouter();
  const [voting, setVoting] = useState<number | null>(null);

  async function handleVote(id: number) {
    setVoting(id);
    try {
      await toggleVote(id);
      router.refresh();
    } finally {
      setVoting(null);
    }
  }

  if (requests.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3 opacity-40">
        <BookOpen className="h-8 w-8 text-muted-foreground" />
        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground">
          The scrolls are empty. Cast the first wish.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {requests.map((req, i) => (
        <div
          key={req.id}
          className={cn(
            "group flex items-center gap-3 p-4 rounded-2xl border transition-all",
            i === 0
              ? "bg-primary/5 border-primary/20 hover:border-primary/30"
              : "bg-muted/10 border-primary/5 hover:border-primary/15 hover:bg-muted/20"
          )}
        >
          {/* Vote button */}
          <button
            onClick={() => handleVote(req.id)}
            disabled={voting === req.id}
            className={cn(
              "flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl transition-all min-w-[44px]",
              req.has_voted
                ? "bg-primary/15 text-primary"
                : "bg-muted/30 text-muted-foreground hover:bg-primary/10 hover:text-primary"
            )}
          >
            <ChevronUp className={cn("h-4 w-4 transition-transform", voting === req.id && "animate-bounce")} />
            <span className="text-[11px] font-black tabular-nums">{req.votes ?? 0}</span>
          </button>

          {/* Content */}
          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex items-center gap-2">
              {/* Type badge */}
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
                  top wish
                </span>
              )}
            </div>
            <p className="font-bold text-sm truncate leading-tight">{req.title}</p>
            {req.artist_name && (
              <p className="text-[10px] text-muted-foreground truncate">{req.artist_name}</p>
            )}
            <p className="text-[9px] font-black uppercase tracking-wider text-muted-foreground/50">
              by {req.username}
              {req.character_class ? (
                <span className="text-primary/40"> · {req.character_class}</span>
              ) : null}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
