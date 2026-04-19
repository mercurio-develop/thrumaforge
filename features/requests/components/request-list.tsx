"use client";

import { useState } from "react";
import { ChevronUp } from "lucide-react";
import { toggleVote } from "@/features/requests/actions/create-request";
import { useRouter } from "next/navigation";
import type { AlbumRequest } from "@/lib/types";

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
      <p className="text-center text-sm text-muted-foreground py-12 opacity-40 font-black uppercase tracking-widest">
        No requests yet
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {requests.map((req) => (
        <div
          key={req.id}
          className="flex items-center gap-3 p-4 rounded-2xl bg-muted/20 border border-primary/5 hover:border-primary/10 transition-all"
        >
          <button
            onClick={() => handleVote(req.id)}
            disabled={voting === req.id}
            className={`flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl transition-all min-w-[48px] ${
              req.has_voted
                ? "bg-primary/10 text-primary"
                : "bg-muted/30 text-muted-foreground hover:bg-primary/5 hover:text-primary"
            }`}
          >
            <ChevronUp className="h-4 w-4" />
            <span className="text-[11px] font-black">{req.votes ?? 0}</span>
          </button>

          <div className="flex-1 min-w-0">
            <p className="font-bold text-sm truncate">{req.title}</p>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
              {req.type}{req.artist_name ? ` · ${req.artist_name}` : ""} · by {req.username}
              {req.character_class ? ` the ${req.character_class}` : ""}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
