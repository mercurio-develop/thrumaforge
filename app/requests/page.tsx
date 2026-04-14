import { Suspense } from "react";
import { getRequests } from "@/features/requests/queries/get-requests";
import { RequestList } from "@/features/requests/components/request-list";
import { CreateRequestDialog } from "@/features/requests/components/create-request-dialog";
import { getCurrentUser } from "@/features/user/actions/get-current-user";
import { Sparkles, MessageSquare } from "lucide-react";

export default async function RequestsPage() {
  const user = await getCurrentUser();
  const requests = getRequests(user?.id);

  return (
    <div className="min-h-screen bg-background flex flex-col relative overflow-hidden">
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12 flex-1 w-full relative z-10">
        <div className="flex flex-col gap-10 mb-12">
          <div className="flex items-start justify-between">
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <div className="bg-primary/10 p-3 rounded-2xl border border-primary/20">
                  <Sparkles className="h-6 w-6 text-primary" />
                </div>
                <h2 className="text-4xl font-black tracking-tighter uppercase italic">
                  Hall of Whispers
                </h2>
              </div>
              <p className="text-muted-foreground text-[10px] font-black uppercase tracking-[0.3em] pl-1">
                Utter your wishes for the Thrumaforge archives
              </p>
            </div>
            
            <CreateRequestDialog />
          </div>

          <div className="bg-muted/10 border border-primary/5 rounded-3xl p-6 backdrop-blur-md">
            <div className="flex items-center gap-2 mb-6">
              <MessageSquare className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">
                Current Requests
              </span>
            </div>
            
            <Suspense fallback={<div className="h-64 flex items-center justify-center font-black uppercase tracking-widest text-muted-foreground/20 italic">Consulting the shadows...</div>}>
              <RequestList requests={requests} currentUser={user} />
            </Suspense>
          </div>
        </div>
      </main>

      {/* Aesthetic background elements */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[120px] -z-10 translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-primary/5 rounded-full blur-[100px] -z-10 -translate-x-1/2 translate-y-1/2" />
    </div>
  );
}
