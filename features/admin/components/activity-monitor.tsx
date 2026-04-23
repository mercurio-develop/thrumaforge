"use client";

import { useEffect, useState } from "react";
import { ActivityItem } from "@/lib/types";

export function ActivityMonitor() {
  const [logs, setLogs] = useState<ActivityItem[]>([]);

  useEffect(() => {
    const fetchLogs = async () => {
      const res = await fetch("/api/activity");
      if (res.ok) setLogs(await res.json());
    };
    fetchLogs();
  }, []);

  return (
    <div className="bg-muted/10 p-4 rounded-xl border border-primary/10">
      <h2 className="text-[10px] font-black uppercase tracking-widest mb-4 text-primary">System Activity</h2>
      <div className="space-y-2">
        {logs.map((log) => (
          <div key={log.id} className="text-[10px] grid grid-cols-[100px,1fr] gap-2 border-b border-white/5 pb-2">
            <span className="text-muted-foreground">{log.created_at.split(' ')[1]}</span>
            <span className="font-mono text-foreground">
              <span className="font-bold text-primary">{log.username}</span> {log.message}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
