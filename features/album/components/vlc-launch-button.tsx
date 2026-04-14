"use client";

import { Monitor } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useIsDesktop } from "@/lib/hooks/use-is-desktop";

export function VlcLaunchButton({ trackId, trackTitle, filePath }: { trackId: number; trackTitle: string; filePath: string }) {
  const isDesktop = useIsDesktop();
  
  // Use cvlc protocol to open directly from browser if handler exists
  const vlcUrl = `cvlc://${filePath}`;

  if (process.env.NODE_ENV === "production") return null;
  if (!isDesktop) return null;

  return (
    <a
      href={vlcUrl}
      className={cn(
        buttonVariants({ variant: "outline", size: "sm" }),
        "gap-1.5"
      )}
      title={`Play ${trackTitle} in VLC`}
    >
      <Monitor className="h-3.5 w-3.5" />
      VLC
    </a>
  );
}
