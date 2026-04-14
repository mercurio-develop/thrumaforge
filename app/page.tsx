import { Suspense } from "react";
import { getArtists, getAvailableLetters, getAvailableGenres } from "@/features/artist/queries/get-artists";
import { InfiniteArtistGrid } from "@/features/artist/components/infinite-artist-grid";
import { Toaster } from "@/components/ui/sonner";
import { getActivity } from "@/features/activity/queries/get-activity";
import { getLibraryStats } from "@/features/activity/queries/get-stats";
import { getRareGenres } from "@/features/activity/queries/get-rare-genres";
import { getAchievements } from "@/features/activity/queries/get-achievements";
import { ScrollOfDeeds } from "@/features/activity/components/scroll-of-deeds";
import { LibraryStats } from "@/features/activity/components/library-stats";
import { RareArtifacts } from "@/features/activity/components/rare-artifacts";
import { LibraryAchievements } from "@/features/activity/components/library-achievements";
import { History, BookOpen, Sparkles } from "lucide-react";
import { getTranslation } from "@/lib/server/localization";
import { DungeonCard } from "@/components/dungeon-card";

import { getCurrentUser } from "@/features/user/actions/get-current-user";
import { ForgedForYou } from "@/features/recommendations/components/forged-for-you";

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
  const { t } = await getTranslation();
  const q = params.q;
  const format = params.format;
  const letter = params.letter;
  const sort = params.sort ?? "name_asc";
  const genre = params.genre;

  const { artists, total } = getArtists(q, 50, 0, format, letter, sort, genre);
  const availableLetters = getAvailableLetters(format, genre);
  const availableGenres = getAvailableGenres();
  const activity = getActivity(20);
  const stats = getLibraryStats();
  const rareGenres = getRareGenres(3);
  const achievements = getAchievements();
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen bg-background flex flex-col relative overflow-hidden">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex-1 w-full">
        <div className="flex flex-col lg:flex-row gap-8">
          <div className="flex-1 min-w-0">
            <div className="flex flex-col gap-4 mb-8">
              <div className="flex items-center justify-between">
                <div className="flex flex-col gap-1">
                  <h2 className="text-2xl font-bold tracking-tight">
                    {q ? `${t('home.results_for')} "${q}"` : letter ? `${t('home.artists_starting')} "${letter}"` : t('home.artists')}
                  </h2>
                  <div className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                    <span className="h-2 w-2 rounded-full bg-primary/40 animate-pulse" />
                    {total} {t('home.artists').toLowerCase()}{total !== 1 ? "s" : ""}
                    {format && <span className="ml-1 text-primary">({format.toUpperCase()})</span>}
                    {genre && <span className="ml-1 text-primary italic">#{genre}</span>}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex-1">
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
          </div>

          <aside className="w-full lg:w-80 shrink-0">
            <div className="sticky top-24 flex flex-col gap-6">
              {/* Stats Section */}
              <DungeonCard 
                header={
                  <div className="flex items-center gap-2">
                    <BookOpen className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">
                      {t('home.archives')}
                    </span>
                  </div>
                }
              >
                <LibraryStats stats={stats} />
              </DungeonCard>

              {/* Loot Section */}
              <DungeonCard variant="pink">
                <RareArtifacts genres={rareGenres} />
              </DungeonCard>

              {/* Achievements Section */}
              <DungeonCard variant="gold">
                <LibraryAchievements achievements={achievements} />
              </DungeonCard>

              <DungeonCard
                header={
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <History className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">
                        {t('home.scroll_deeds')}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-primary/5 border border-primary/10">
                      <span className="relative flex h-1.5 w-1.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-primary"></span>
                      </span>
                      <span className="text-[8px] font-black uppercase text-primary">{t('home.live')}</span>
                    </div>
                  </div>
                }
              >
                <Suspense fallback={<div className="h-64 flex items-center justify-center font-black uppercase tracking-widest text-muted-foreground/20 italic">{t('home.scroll_deeds')}...</div>}>
                  <ScrollOfDeeds activity={activity} />
                </Suspense>
              </DungeonCard>

              {user && user.character_class && (
                <ForgedForYou user={user} />
              )}

              {/* Add request shortcut card */}
              <DungeonCard 
                variant="default"
                className="group overflow-hidden bg-primary/5 border-primary/10"
              >
                <div className="relative z-10 flex flex-col gap-3">
                  <h3 className="text-sm font-black uppercase tracking-tight italic">{t('home.seeking_title')}</h3>
                  <p className="text-[10px] text-muted-foreground font-medium">{t('home.seeking_desc')}</p>
                  <a href="/requests" className="text-[9px] font-black uppercase tracking-widest text-primary hover:underline transition-all">{t('home.visit_hall')} →</a>
                </div>
                <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:scale-110 transition-transform">
                  <Sparkles className="h-16 w-16" />
                </div>
              </DungeonCard>
            </div>
          </aside>
        </div>
      </main>

      <Toaster position="bottom-center" />
    </div>
  );
}
