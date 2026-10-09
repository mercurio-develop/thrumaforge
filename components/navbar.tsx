"use client";

import Link from "next/link";
import {ListMusic, ShieldCheck, Shield, LogOut, Music, ClipboardList} from "lucide-react";
import { homePath, playlistsPath, requestsPath } from "@/paths";
import { CreateArtistDialog } from "@/features/artist/components/create-artist-dialog";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { useAdmin } from "@/features/admin/context/admin-context";
import { Button } from "@/components/ui/button";

const isDev = process.env.NODE_ENV === "development";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const isHome = pathname === "/" || pathname === homePath();
  const { isAdmin, toggleAdmin, canBeAdmin } = useAdmin();
  const [mounted, setMounted] = useState(false);
  const [onlineCount, setOnlineCount] = useState(1);
  
  useEffect(() => {
    setMounted(true);
    
    // Heartbeat for online count
    const fetchOnline = async () => {
      try {
        const res = await fetch("/api/stats/online");
        if (res.ok) {
          const data = await res.json();
          setOnlineCount(data.count);
        }
      } catch {}
    };

    fetchOnline();
    const interval = setInterval(fetchOnline, 30000); // Every 30s
    return () => clearInterval(interval);
  }, []);

  if (pathname === "/login") return null;

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    localStorage.removeItem("thrumaforge-admin");
    window.location.href = "/";
  }

  return (
    <nav className="border-b border-primary/5 bg-background/80 backdrop-blur-xl py-3 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link href={homePath()} className="flex items-center gap-3 group shrink-0">
            <div className="bg-primary text-primary-foreground h-10 w-10 rounded-2xl shadow-xl shadow-primary/20 flex items-center justify-center rotate-[-5deg] group-hover:rotate-0 group-hover:scale-110 transition-all duration-500">
              <Music className="h-6 w-6" />
            </div>
            <span className="text-2xl font-black tracking-tighter uppercase italic transition-colors group-hover:text-primary">
              Thrumaforge
            </span>
          </Link>
          
          {mounted && (
            <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted/20 border border-border/5">
              <div className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
              </div>
              <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">
                {onlineCount} {onlineCount === 1 ? 'User' : 'Users'} Online
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-4 shrink-0">
          {mounted && isAdmin && canBeAdmin && (
            <>
              <Link href="/admin" className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-all">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span className="text-[9px] font-black uppercase tracking-widest">Dashboard</span>
              </Link>
              <button 
                onClick={toggleAdmin}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/20 animate-in fade-in zoom-in duration-300 hover:scale-105 transition-transform cursor-pointer"
              >
                <span className="text-[9px] font-black uppercase tracking-widest">Exit Admin</span>
              </button>
            </>
          )}

          {mounted && !canBeAdmin && (
            <Link
              href="/login"
              title="Admin Login"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-muted-foreground opacity-60 hover:opacity-100 transition-all hover:bg-primary/5 hover:text-primary text-[9px] font-black uppercase tracking-widest border border-border/10"
            >
              <Shield className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Admin</span>
            </Link>
          )}

          {mounted && !isAdmin && canBeAdmin && (
            <Button
              variant="ghost"
              size="icon"
              title="Enter admin mode"
              onClick={toggleAdmin}
              className="h-9 w-9 rounded-full text-muted-foreground opacity-40 hover:opacity-100 transition-all hover:bg-primary/5 hover:text-primary"
            >
              <Shield className="h-4 w-4" />
            </Button>
          )}

          {mounted && isAdmin && canBeAdmin && (
            <div className="hidden sm:block mr-1 pr-4 border-r border-primary/5">
              <CreateArtistDialog />
            </div>
          )}

          <div className="flex items-center bg-muted/30 rounded-full p-1 border border-border/10">
            <Link 
              href={homePath()} 
              className={cn(
                "text-[9px] font-black uppercase tracking-[0.2em] transition-all px-4 py-2 rounded-full",
                isHome ? "bg-primary text-primary-foreground shadow-lg" : "text-muted-foreground hover:text-foreground"
              )}
            >
              Library
            </Link>
            <Link
              href={playlistsPath()}
              className={cn(
                "text-[9px] font-black uppercase tracking-[0.2em] transition-all flex items-center gap-2 px-4 py-2 rounded-full",
                pathname.startsWith("/playlists") ? "bg-primary text-primary-foreground shadow-lg" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <ListMusic className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Playlists</span>
            </Link>
            <Link
              href={requestsPath()}
              className={cn(
                "text-[9px] font-black uppercase tracking-[0.2em] transition-all flex items-center gap-2 px-4 py-2 rounded-full",
                pathname.startsWith("/requests") ? "bg-primary text-primary-foreground shadow-lg" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <ClipboardList className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Requests</span>
            </Link>
          </div>

          {mounted && canBeAdmin && (
            <Button
              variant="ghost"
              size="icon"
              onClick={handleLogout}
              title="Log out"
              className="h-9 w-9 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors opacity-40 hover:opacity-100"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </nav>
  );
}
