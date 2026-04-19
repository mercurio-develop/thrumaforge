import { Suspense } from "react";
import { getArtists, getAvailableLetters, getAvailableGenres } from "@/features/artist/queries/get-artists";
import { InfiniteArtistGrid } from "@/features/artist/components/infinite-artist-grid";
import { Toaster } from "@/components/ui/sonner";
import { ScrollOfDeeds } from "@/features/activity/components/scroll-of-deeds";
import { ScrollText } from "lucide-react";

interface HomePageProps {
  searchParams: Promise<{ 
    q?: string; 
    format?: string; 
    letter?: string; 
    sort?: string; 
    genre?: string 
  }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const q = params.q;
  const format = params.format;
  const letter = params.letter;
  const sort = params.sort ?? "name_asc";
  const genre = params.genre;

  const { artists, total } = getArtists(q, 50, 0, format, letter, sort, genre);
  const availableLetters = getAvailableLetters(format, genre);
  const availableGenres = getAvailableGenres();

  return (
    <div className="min-h-screen bg-background flex flex-col relative overflow-hidden">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex-1 w-full">
        <div className="flex flex-col gap-4 mb-8">
          <div className="flex items-center justify-between">
            <div className="flex flex-col gap-1">
              <h2 className="text-2xl font-bold tracking-tight">
                {q ? `Results for "${q}"` : letter ? `Artists starting with "${letter}"` : "Artists"}
              </h2>
              <div className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                <span className="h-2 w-2 rounded-full bg-primary/40 animate-pulse" />
                {total} artist{total !== 1 ? "s" : ""}
                {format && <span className="ml-1 text-primary">({format.toUpperCase()})</span>}
                {genre && <span className="ml-1 text-primary italic">#{genre}</span>}
              </div>
            </div>
          </div>
        </div>

        <div className="flex gap-6 items-start">
          <div className="flex-1 min-w-0">
            <InfiniteArtistGrid
              initialArtists={artists}
              total={total}
              query={q}
              format={format}
              sort={sort}
              genre={genre}
              availableLetters={availableLetters}
              availableGenres={availableGenres}
            />
          </div>

          {/* Scroll of Deeds — right sidebar */}
          <aside className="hidden xl:flex flex-col w-72 shrink-0 sticky top-24 gap-3">
            <div className="flex items-center gap-2 px-1">
              <ScrollText className="h-3.5 w-3.5 text-primary/50" />
              <span className="text-[9px] font-black uppercase tracking-[0.3em] text-muted-foreground opacity-60">
                Scroll of Deeds
              </span>
            </div>
            <div className="rounded-2xl border border-primary/5 bg-muted/10 overflow-hidden">
              <Suspense fallback={
                <div className="p-4 text-[9px] font-black uppercase tracking-widest text-muted-foreground/30 text-center">
                  Reading the scrolls…
                </div>
              }>
                <ScrollOfDeeds />
              </Suspense>
            </div>
          </aside>
        </div>
      </main>

      <Toaster position="bottom-center" />
    </div>
  );
}
