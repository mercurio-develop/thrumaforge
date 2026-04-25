"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Camera, Disc3 } from "lucide-react";
import { toast } from "sonner";
import { useAdmin } from "@/features/admin/context/admin-context";
import { cn } from "@/lib/utils";

interface ArtistAvatarProps {
  artistId: number;
  thumbnailPath: string | null;
  name: string;
}

export function ArtistAvatar({ artistId, thumbnailPath, name }: ArtistAvatarProps) {
  const { isAdmin } = useAdmin();
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [imgError, setImgError] = useState(false);

  const handleFile = async (file: File) => {
    setPreview(URL.createObjectURL(file));
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`/api/artists/${artistId}/thumbnail`, {
        method: "POST",
        body: fd,
      });
      if (res.ok) {
        toast.success("Thumbnail updated");
        setImgError(false);
        router.refresh();
      } else {
        const { error } = await res.json().catch(() => ({}));
        toast.error(error ?? "Upload failed");
        setPreview(null);
      }
    } finally {
      setUploading(false);
    }
  };

  const imgSrc = !imgError ? (preview ?? (thumbnailPath ? `/api/artists/${artistId}/thumbnail` : null)) : null;

  return (
    <div
      className={cn(
        "h-32 w-32 rounded-3xl bg-muted/30 flex items-center justify-center flex-shrink-0 relative overflow-hidden border border-primary/10 shadow-2xl shadow-black/20 transition-all duration-500",
        isAdmin ? "cursor-pointer group/avatar hover:border-primary/30" : ""
      )}
      onClick={() => isAdmin && inputRef.current?.click()}
      title={isAdmin ? "Click to change photo" : undefined}
    >
      {imgSrc ? (
        <Image 
          src={imgSrc} 
          alt={name} 
          fill
          sizes="128px"
          quality={75}
          className="object-cover group-hover/avatar:scale-110 transition-transform duration-700" 
          onError={() => setImgError(true)}
        />
      ) : (
        <Disc3 className="h-12 w-12 text-muted-foreground opacity-30" />
      )}

      {isAdmin && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center opacity-0 group-hover/avatar:opacity-100 transition-all duration-300">
          {uploading ? (
            <div className="h-6 w-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          ) : (
            <>
              <Camera className="h-6 w-6 text-white mb-2" />
              <span className="text-[8px] font-black uppercase tracking-widest text-white/80">Update Photo</span>
            </>
          )}
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
          e.target.value = "";
        }}
      />
    </div>
  );
}
