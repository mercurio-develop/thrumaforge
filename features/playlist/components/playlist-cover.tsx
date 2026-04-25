"use client";

import { ListMusic, ImageIcon } from "lucide-react";
import Image from "next/image";
import { updatePlaylistCover } from "../actions/update-playlist-cover";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface PlaylistCoverProps {
  playlistId: number;
  coverPath: string | null;
  name: string;
  size?: "sm" | "lg";
  editable?: boolean;
  className?: string;
}

export function PlaylistCover({ 
  playlistId, 
  coverPath, 
  name, 
  size = "sm", 
  editable = false,
  className
}: PlaylistCoverProps) {
  const handleUpdateCover = async () => {
    if (!editable) return;
    const url = window.prompt("Enter cover image URL:", coverPath || "");
    if (url === null) return;

    const res = await updatePlaylistCover(playlistId, url);
    if (res.error) {
      toast.error(res.error);
    } else {
      toast.success("Playlist cover updated");
    }
  };

  const isLarge = size === "lg";

  return (
    <div 
      onClick={handleUpdateCover}
      className={cn(
        "relative shrink-0 rounded-2xl overflow-hidden flex items-center justify-center border border-primary/10 bg-primary/5 shadow-xl transition-all group",
        !className && (isLarge ? "h-32 w-32" : "h-12 w-12"),
        editable && "cursor-pointer hover:border-primary/40 hover:bg-primary/10",
        className
      )}
    >
      {coverPath ? (
        <Image 
          src={coverPath} 
          alt={name} 
          fill
          sizes={isLarge ? "128px" : "48px"}
          quality={60}
          className="object-cover transition-transform duration-500 group-hover:scale-110"
          onError={(e) => {
            (e.target as HTMLImageElement).style.display = "none";
          }}
        />
      ) : (
        <ListMusic className={cn("text-primary opacity-30", isLarge ? "h-12 w-12" : "h-6 w-6")} />
      )}

      {editable && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300">
          <ImageIcon className="h-6 w-6 text-white mb-2" />
          <span className="text-[8px] font-black uppercase tracking-widest text-white/80">Change Cover</span>
        </div>
      )}
    </div>
  );
}
