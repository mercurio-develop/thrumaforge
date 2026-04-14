"use client";

import { useState } from "react";
import { Play, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePlayer } from "@/features/player/context/player-context";
import { getFilteredTracksAction } from "../actions/get-filtered-tracks";
import { toast } from "sonner";

interface PlayAllButtonProps {
  q?: string;
  format?: string;
  total: number;
}

export function PlayAllButton({ q, format, total }: PlayAllButtonProps) {
  const { playTrack } = usePlayer();
  const [loading, setLoading] = useState(false);

  const handlePlayAll = async () => {
    if (total === 0) return;
    setLoading(true);
    try {
      const tracks = await getFilteredTracksAction(q, format);
      if (tracks.length > 0) {
        playTrack(tracks[0], tracks, { 
          type: "album", 
          id: -1, 
          name: q ? `Search: ${q}` : "Entire Library" 
        });
        toast.success(`Playing all ${tracks.length} tracks`);
      }
    } catch (err) {
      console.error("Failed to play all:", err);
      toast.error("Failed to load tracks");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button 
      size="sm" 
      onClick={handlePlayAll} 
      disabled={loading || total === 0}
      className="gap-2 rounded-full px-4 shadow-lg shadow-primary/20"
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Play className="h-4 w-4 fill-current" />
      )}
      Play All
    </Button>
  );
}
