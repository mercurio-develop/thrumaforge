import { getRequests } from "@/features/requests/queries/get-requests";
import { getCurrentHero } from "@/lib/server/auth";
import { RequestList } from "@/features/requests/components/request-list";
import { CreateRequestDialog } from "@/features/requests/components/create-request-dialog";
import { Sparkles, ScrollText } from "lucide-react";

export default async function RequestsPage() {
  const user = await getCurrentHero();
  const requests = getRequests(user?.id);

  return (
    <div className="max-w-2xl mx-auto px-4 py-10 space-y-8">
      {/* Header */}
      <div className="space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="bg-primary/10 text-primary h-9 w-9 rounded-xl flex items-center justify-center">
                <Sparkles className="h-4 w-4" />
              </div>
              <h1 className="text-2xl font-black tracking-tighter uppercase">Oracle</h1>
            </div>
            <p className="text-[10px] font-black uppercase tracking-[0.25em] text-muted-foreground opacity-50 pl-11">
              Speak your wish — the forge may answer
            </p>
          </div>
          <CreateRequestDialog />
        </div>

        {/* Stats bar */}
        {requests.length > 0 && (
          <div className="flex items-center gap-4 px-4 py-3 rounded-2xl bg-muted/20 border border-primary/5">
            <div className="flex items-center gap-2">
              <ScrollText className="h-3.5 w-3.5 text-primary/50" />
              <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                {requests.length} wish{requests.length !== 1 ? "es" : ""} pending
              </span>
            </div>
            <div className="h-4 w-px bg-border/50" />
            <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
              {requests.reduce((s, r) => s + (r.votes ?? 0), 0)} total votes
            </span>
          </div>
        )}
      </div>

      <RequestList requests={requests} />
    </div>
  );
}
