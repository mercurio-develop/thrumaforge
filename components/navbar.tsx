"use client";

import Link from "next/link";
import { ListMusic, ShieldCheck, Shield, LogOut, Users, Sparkles, Coffee, Swords, Heart, Ghost } from "lucide-react";

import { homePath, playlistsPath, requestsPath, tavernPath } from "@/paths";
import { CreateArtistDialog } from "@/features/artist/components/create-artist-dialog";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { useAdmin } from "@/features/admin/context/admin-context";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/features/user/actions/get-current-user";
import { User as UserType } from "@/lib/types";
import { LanguageSwitcher } from "./language-switcher";
import { useTranslation } from "@/lib/i18n";

const isDev = process.env.NODE_ENV === "development";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useTranslation();
  const isHome = pathname === "/" || pathname === homePath();
  const { isAdmin, toggleAdmin } = useAdmin();
  const [mounted, setMounted] = useState(false);
  const [onlineCount, setOnlineCount] = useState(1);
  const [user, setUser] = useState<UserType | null>(null);
  
  useEffect(() => {
    setMounted(true);
    
    const fetchUser = async () => {
      const u = await getCurrentUser();
      setUser(u);
    };

    fetchUser();
    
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
    router.push("/login");
  }

  return (
    <nav className="border-b border-primary/5 bg-background/80 backdrop-blur-xl py-3 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link href={homePath()} className="flex items-center gap-3 group shrink-0">
            <div className="bg-primary text-primary-foreground h-10 w-10 rounded-2xl shadow-xl shadow-primary/20 flex items-center justify-center rotate-[-5deg] group-hover:rotate-0 group-hover:scale-110 transition-all duration-500">
              <span className="text-2xl font-black mb-1">ᚦ</span>
            </div>
            <span className="text-2xl font-black tracking-tighter uppercase italic transition-colors group-hover:text-primary">
              Thrumaforge
            </span>
          </Link>
          
          {mounted && (
            <div className="hidden lg:flex items-center gap-4">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted/20 border border-border/5">
                <div className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                </div>
                <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">
                  {onlineCount} {t('nav.users_online')}
                </span>
              </div>

              {user ? (
                <div 
                  className="flex items-center gap-3 px-4 py-1.5 rounded-2xl bg-primary/5 border border-primary/10 group hover:border-primary/30 transition-all cursor-pointer"
                  onClick={() => window.dispatchEvent(new CustomEvent('open-identity'))}
                >
                  <div className="flex flex-col items-end">
                    <span className="text-[9px] font-black uppercase tracking-widest text-primary/80 group-hover:text-primary">
                      {user.username}
                    </span>
                    <div className="flex items-center gap-1">
                      <span className="text-[7px] font-bold text-muted-foreground/60 uppercase italic">
                        {user.is_anonymous ? t('nav.walking_shadows') : `${t('nav.level')} ${user.level} ${user.character_class}`}
                      </span>
                    </div>
                  </div>
                  <div className={cn(
                    "h-7 w-7 rounded-lg flex items-center justify-center border shadow-inner group-hover:scale-110 transition-transform",
                    user.is_anonymous ? "bg-slate-500/10 border-slate-500/20" : "bg-primary/10 border-primary/20"
                  )}>
                    {user.is_anonymous ? (
                      <Ghost className="h-3.5 w-3.5 text-slate-500" />
                    ) : (
                      <span className="text-[10px] font-black text-primary">L{user.level}</span>
                    )}
                  </div>
                </div>
              ) : (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => window.dispatchEvent(new CustomEvent('open-identity'))}
                  className="h-9 px-4 rounded-full text-[9px] font-black uppercase tracking-widest text-muted-foreground border border-dashed border-border/20 hover:border-primary/40 hover:text-primary transition-all"
                >
                  Who goes there?
                </Button>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-4 shrink-0">
          {mounted && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => window.dispatchEvent(new CustomEvent('open-patron'))}
              className="h-9 w-9 rounded-full text-amber-500 hover:text-amber-400 hover:bg-amber-500/10 transition-colors opacity-60 hover:opacity-100"
              title="Support the Forge"
            >
              <Heart className="h-4 w-4 fill-current" />
            </Button>
          )}

          {mounted && isDev && (
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleAdmin}
              title={isAdmin ? "Exit admin mode" : "Enter admin mode"}
              className={cn("h-9 w-9 rounded-full transition-all", isAdmin ? "text-primary bg-primary/5 shadow-inner" : "text-muted-foreground opacity-40 hover:opacity-100")}
            >
              {isAdmin ? <ShieldCheck className="h-4 w-4" /> : <Shield className="h-4 w-4" />}
            </Button>
          )}

          {mounted && isAdmin && (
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
              {t('nav.library')}
            </Link>
            <Link
              href={requestsPath()}
              className={cn(
                "text-[9px] font-black uppercase tracking-[0.2em] transition-all flex items-center gap-2 px-4 py-2 rounded-full",
                pathname.startsWith("/requests") ? "bg-primary text-primary-foreground shadow-lg" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t('nav.whispers')}</span>
            </Link>
            <Link
              href={tavernPath()}
              className={cn(
                "text-[9px] font-black uppercase tracking-[0.2em] transition-all flex items-center gap-2 px-4 py-2 rounded-full",
                pathname.startsWith("/tavern") ? "bg-primary text-primary-foreground shadow-lg" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Coffee className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t('nav.tavern')}</span>
            </Link>
            <Link
              href={playlistsPath()}
              className={cn(
                "text-[9px] font-black uppercase tracking-[0.2em] transition-all flex items-center gap-2 px-4 py-2 rounded-full",
                pathname.startsWith("/playlists") ? "bg-primary text-primary-foreground shadow-lg" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <ListMusic className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t('nav.playlists')}</span>
            </Link>
          </div>

          <LanguageSwitcher />

          <Button
            variant="ghost"
            size="icon"
            onClick={handleLogout}
            title={t('nav.logout')}
            className="h-9 w-9 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors opacity-40 hover:opacity-100"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </nav>
  );
}
