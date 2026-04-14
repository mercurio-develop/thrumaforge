"use client";

import { useState } from "react";
import { toast } from "sonner";
import { MonitorPlay } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiVlcPath } from "@/paths";
import { useIsDesktop } from "@/lib/hooks/use-is-desktop";

export function VlcAlbumButton({ 
  trackIds, 
  title 
}: { 
  trackIds: number[]; 
  title: string;
}) {
  const [loading, setLoading] = useState(false);
  const isDesktop = useIsDesktop();

  if (process.env.NODE_ENV === "production") return null;
  if (!isDesktop) return null;

  async function launch() {
    setLoading(true);
    try {
      const res = await fetch(apiVlcPath(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trackIds }),
      });
      if (!res.ok) throw new Error("VLC launch failed");
      toast.success(`Playing album in VLC — ${title}`);
    } catch {
      toast.error("Failed to launch VLC");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button
      variant="outline"
      onClick={launch}
      disabled={loading}
      className="gap-2"
    >
      <MonitorPlay className="h-4 w-4" />
      Play Album in VLC
    </Button>
  );
}
