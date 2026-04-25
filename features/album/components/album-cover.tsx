"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import { Camera, Music2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { updateAlbumCover } from "../actions/update-album-cover";
import { useAdmin } from "@/features/admin/context/admin-context";

export function AlbumCover({ 
  albumId, 
  title, 
  coverPath 
}: { 
  albumId: number; 
  title: string; 
  coverPath: string | null;
}) {
  const { isAdmin } = useAdmin();
  const [isHovering, setIsHovering] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [timestamp, setTimestamp] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const canEdit = isAdmin && process.env.NODE_ENV !== "production";

  useEffect(() => {
    setTimestamp(Date.now());
  }, [coverPath]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append("image", file);

    try {
      const res = await updateAlbumCover(albumId, formData);
      if (res.error) {
        toast.error(`Failed to update cover: ${res.error}`);
      } else {
        toast.success("Album cover updated!");
      }
    } catch (err) {
      toast.error("An unexpected error occurred");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const getImgSrc = () => {
    if (!coverPath) return null;
    let url = `/api/cover/${albumId}`;
    return timestamp ? `${url}?t=${timestamp}` : url;
  };

  const imgSrc = getImgSrc();

  return (
    <div 
      className="relative h-40 w-40 shrink-0 rounded-lg overflow-hidden bg-muted flex items-center justify-center border group"
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
    >
      {imgSrc ? (
        <Image
          src={imgSrc}
          alt={title}
          fill
          sizes="160px"
          quality={75}
          className="object-cover"
        />
      ) : (
        <Music2 className="h-16 w-16 text-muted-foreground" />
      )}

      {/* Hover Overlay */}
      {canEdit && (
        <div 
          className={`absolute inset-0 bg-black/60 flex flex-col items-center justify-center gap-2 transition-opacity duration-200 cursor-pointer ${
            isHovering || isUploading ? "opacity-100" : "opacity-0"
          }`}
          onClick={() => !isUploading && fileInputRef.current?.click()}
        >
          {isUploading ? (
            <Loader2 className="h-8 w-8 text-white animate-spin" />
          ) : (
            <>
              <Camera className="h-8 w-8 text-white" />
              <span className="text-white text-xs font-bold uppercase tracking-wider">Update</span>
            </>
          )}
        </div>
      )}

      {canEdit && (
        <input
          type="file"
          ref={fileInputRef}
          className="hidden"
          accept="image/*"
          onChange={handleFileChange}
        />
      )}
    </div>
  );
}
