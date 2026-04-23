import Link from "next/link";
import { ListMusic, ArrowLeft, ChevronRight } from "lucide-react";
import { getPlaylists } from "@/features/playlist/queries/get-playlists";
import { homePath, playlistPath } from "@/paths";
import { Button } from "@/components/ui/button";
import { CreatePlaylistDialog } from "@/features/playlist/components/create-playlist-dialog";
import { PlaylistCover } from "@/features/playlist/components/playlist-cover";

export default async function PlaylistsPage() {
  const playlists = getPlaylists();

  return (
    <div className="min-h-screen bg-background pb-32">
      <header className="border-b border-primary/5 bg-background/80 backdrop-blur-xl sticky top-[64px] z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <Link
            href={homePath()}
            className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground hover:text-primary transition-all group"
          >
            <ArrowLeft className="h-3.5 w-3.5 group-hover:-translate-x-1 transition-transform" />
            Back to Library
          </Link>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
            <span className="text-[10px] font-black uppercase tracking-[0.3em]">Personal Collections</span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-12">
          <div className="space-y-2">
            <h2 className="text-4xl font-black tracking-tighter uppercase italic">Playlists</h2>
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground opacity-60">
              {playlists.length} active collection{playlists.length !== 1 ? "s" : ""}
            </p>
          </div>
          <CreatePlaylistDialog />
        </div>

        {playlists.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32 rounded-3xl border border-dashed border-primary/10 bg-muted/20 gap-6">
            <div className="h-20 w-20 rounded-full bg-zinc-900 flex items-center justify-center border border-white/5 shadow-2xl">
              <ListMusic className="h-8 w-8 text-primary opacity-20" />
            </div>
            <div className="text-center space-y-2">
              <h3 className="text-sm font-black uppercase tracking-[0.2em]">No Collections Found</h3>
              <p className="text-xs text-muted-foreground opacity-60 max-w-[240px]">Start adding tracks from your library to create a playlist.</p>
            </div>
            <Link href={homePath()}>
              <Button variant="outline" className="rounded-full px-8 h-11 text-[10px] font-black uppercase tracking-widest bg-background/50">
                Explore Music
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {playlists.map((playlist) => (
              <Link
                key={playlist.id}
                href={playlistPath(playlist.id)}
                className="group p-5 rounded-3xl border border-primary/5 bg-card/50 hover:bg-muted/30 hover:border-primary/20 hover:shadow-2xl hover:shadow-primary/5 transition-all duration-300 flex flex-col gap-6"
              >
                <div className="relative aspect-square w-full rounded-2xl overflow-hidden shadow-xl group-hover:scale-[1.02] transition-transform duration-500">
                  <PlaylistCover 
                    playlistId={playlist.id} 
                    coverPath={playlist.cover_path} 
                    name={playlist.name} 
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-300" />
                </div>
                
                <div className="flex items-center justify-between gap-4 px-1">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-bold tracking-tight group-hover:text-primary transition-colors truncate">
                      {playlist.name}
                    </h3>
                    <p className="text-[9px] font-black text-muted-foreground uppercase tracking-[0.2em] mt-1 opacity-50">
                      Created {new Date(playlist.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="h-8 w-8 rounded-full bg-zinc-900 border border-white/5 flex items-center justify-center text-muted-foreground group-hover:text-primary group-hover:border-primary/20 transition-all">
                    <ChevronRight className="h-4 w-4" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
