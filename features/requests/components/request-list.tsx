"use client";

import { Music, BookOpen } from "lucide-react";
import type { AlbumRequest } from "@/lib/types";
import { cn } from "@/lib/utils";

export function RequestList({ requests }: { requests: AlbumRequest[] }) {
  if (requests.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3 opacity-40">
        <BookOpen className="h-8 w-8 text-muted-foreground" />
        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground">
          The scrolls are empty.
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
            "flex items-center gap-4 p-4 rounded-2xl border transition-all",
            i === 0
              ? "bg-primary/5 border-primary/20"
              : "bg-muted/10 border-primary/5"
          )}
        >
          {/* Vote count */}
          <div className="flex flex-col items-center gap-0.5 min-w-[36px] text-muted-foreground/50">
            <span className="text-sm font-black tabular-nums">{req.votes ?? 0}</span>
            <span className="text-[8px] font-black uppercase tracking-widest">votes</span>
          </div>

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
                  top wish
                </span>
              )}
            </div>
            <p className="font-bold text-sm truncate leading-tight">{req.title}</p>
            {req.artist_name && (
              <p className="text-[10px] text-muted-foreground truncate">{req.artist_name}</p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
