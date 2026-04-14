"use client";

import { AlbumRequest, User } from "@/lib/types";
import { toggleVote } from "../actions/create-request";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChevronUp, Music, User as UserIcon, Calendar, CheckCircle2, Clock, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";

export function RequestList({ requests, currentUser }: { requests: AlbumRequest[], currentUser: User | null }) {
  if (requests.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center gap-4 opacity-30 grayscale">
        <Music className="h-12 w-12" />
        <div className="font-black uppercase tracking-widest text-xs">The Hall is silent...</div>
      </div>
    );
  }

  const handleVote = async (requestId: number) => {
    if (!currentUser) {
      toast.error("Identify yourself first!");
      return;
    }
    try {
      await toggleVote(requestId);
    } catch (error) {
      toast.error("Failed to echo the whisper.");
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {requests.map((request) => (
        <div 
          key={request.id}
          className="group flex items-center gap-6 p-5 rounded-2xl bg-muted/20 border border-primary/5 hover:border-primary/20 transition-all duration-300"
        >
          <div className="flex flex-col items-center gap-1 min-w-[60px]">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => handleVote(request.id)}
              className={cn(
                "h-12 w-12 rounded-xl transition-all border",
                request.has_voted 
                  ? "bg-primary/20 border-primary/40 text-primary shadow-lg shadow-primary/10" 
                  : "bg-muted/30 border-transparent hover:bg-muted/50 text-muted-foreground"
              )}
            >
              <ChevronUp className={cn("h-6 w-6 transition-transform", request.has_voted && "scale-125")} />
            </Button>
            <span className={cn("text-xs font-black uppercase tracking-widest", request.has_voted ? "text-primary" : "text-muted-foreground")}>
              {request.votes}
            </span>
          </div>

          <div className="flex-1 flex flex-col gap-2">
            <div className="flex items-center gap-3">
              <h3 className="text-lg font-black tracking-tight uppercase italic group-hover:text-primary transition-colors">
                {request.title}
              </h3>
              <Badge 
                variant="outline" 
                className={cn(
                  "text-[8px] font-black uppercase tracking-widest py-0.5 px-2",
                  request.status === 'pending' ? "bg-amber-500/10 text-amber-500 border-amber-500/20" :
                  request.status === 'manifested' ? "bg-green-500/10 text-green-500 border-green-500/20" :
                  "bg-destructive/10 text-destructive border-destructive/20"
                )}
              >
                {request.status === 'pending' && <Clock className="h-2.5 w-2.5 mr-1 inline" />}
                {request.status === 'manifested' && <CheckCircle2 className="h-2.5 w-2.5 mr-1 inline" />}
                {request.status === 'rejected' && <XCircle className="h-2.5 w-2.5 mr-1 inline" />}
                {request.status}
              </Badge>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              {request.artist_name && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <UserIcon className="h-3 w-3" />
                  <span className="text-[10px] font-bold uppercase tracking-widest">{request.artist_name}</span>
                </div>
              )}
              <div className="flex items-center gap-2 text-muted-foreground/60">
                <span className="text-[9px] font-bold uppercase tracking-widest italic">Seeker:</span>
                <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">{request.username}</span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground/40">
                <Calendar className="h-3 w-3" />
                <span className="text-[10px] font-medium uppercase tracking-tighter">
                  {formatDistanceToNow(new Date(request.created_at), { addSuffix: true })}
                </span>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
