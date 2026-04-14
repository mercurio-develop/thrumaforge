import { Suspense } from "react";
import { getComments } from "@/features/comments/queries/get-comments";
import { TavernChat } from "@/features/comments/components/tavern-chat";
import { getCurrentUser } from "@/features/user/actions/get-current-user";
import { Coffee, Terminal } from "lucide-react";
import { DungeonCard } from "@/components/dungeon-card";

export default async function TavernPage() {
  const user = await getCurrentUser();
  const comments = getComments('general', 0);

  return (
    <div className="min-h-screen bg-background flex flex-col relative overflow-hidden">
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12 flex-1 w-full relative z-10">
        <div className="flex flex-col gap-10 mb-12">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <div className="bg-amber-500/10 p-3 rounded-2xl border border-amber-500/20 text-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.1)]">
                <Terminal className="h-6 w-6" />
              </div>
              <h2 className="text-4xl font-black tracking-tighter uppercase italic">
                The Obsidian Tavern
              </h2>
            </div>
            <p className="text-muted-foreground text-[10px] font-black uppercase tracking-[0.3em] pl-1 opacity-60">
              Rest your weary bones and etch your story into the table
            </p>
          </div>

          <DungeonCard variant="shadow" className="p-0 border-none">
            <Suspense fallback={<div className="h-[600px] flex items-center justify-center font-black uppercase tracking-widest text-muted-foreground/20 italic">Pouring the ale...</div>}>
              <TavernChat 
                initialComments={comments} 
                currentUser={user} 
              />
            </Suspense>
          </DungeonCard>
        </div>
      </main>

      {/* Aesthetic background elements */}
      <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-amber-500/5 rounded-full blur-[120px] -z-10 -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-0 right-0 w-[300px] h-[300px] bg-amber-500/5 rounded-full blur-[100px] -z-10 translate-x-1/2 translate-y-1/2" />
    </div>
  );
}
