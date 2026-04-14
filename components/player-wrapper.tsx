"use client";

import { usePathname } from "next/navigation";
import { TrackPlayer } from "@/features/album/components/track-player";

export function PlayerWrapper() {
  const pathname = usePathname();
  if (pathname === "/login") return null;
  return <TrackPlayer />;
}
