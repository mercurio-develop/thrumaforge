import { getRequests } from "@/features/requests/queries/get-requests";
import { getCurrentHero } from "@/lib/server/auth";
import { RequestList } from "@/features/requests/components/request-list";
import { CreateRequestDialog } from "@/features/requests/components/create-request-dialog";
import { Sparkles } from "lucide-react";

export default async function RequestsPage() {
  const user = await getCurrentHero();
  const requests = getRequests(user?.id);

  return (
    <div className="max-w-2xl mx-auto px-4 py-10 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tighter uppercase flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Oracle
          </h1>
          <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground opacity-50 mt-1">
            Request music for the forge
          </p>
        </div>
        <CreateRequestDialog />
      </div>
      <RequestList requests={requests} />
    </div>
  );
}
