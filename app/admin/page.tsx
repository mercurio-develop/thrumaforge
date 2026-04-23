import { ActivityMonitor } from "@/features/admin/components/activity-monitor";

export default function AdminPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-10 space-y-8">
      <h1 className="text-2xl font-black uppercase tracking-tighter">Admin Dashboard</h1>
      <ActivityMonitor />
    </div>
  );
}
