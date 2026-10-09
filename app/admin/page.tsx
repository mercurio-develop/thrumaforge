import { ActivityMonitor } from "@/features/admin/components/activity-monitor";
import { requireAdmin } from "@/lib/server/auth";
import { redirect } from "next/navigation";

export default async function AdminPage() {
  try {
    await requireAdmin();
  } catch (err) {
    redirect("/login");
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 space-y-8">
      <h1 className="text-2xl font-black uppercase tracking-tighter">Admin Dashboard</h1>
      <ActivityMonitor />
    </div>
  );
}

