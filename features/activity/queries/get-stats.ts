import { getDb } from "@/lib/db";

export interface LibraryStats {
  totalUsers: number;
  totalRequests: number;
  totalPlays: number;
  topSeeker: {
    username: string;
    count: number;
  } | null;
}

export function getLibraryStats(): LibraryStats {
  const db = getDb();
  
  const totalUsers = (db.prepare("SELECT COUNT(*) as count FROM users").get() as { count: number }).count;
  const totalRequests = (db.prepare("SELECT COUNT(*) as count FROM requests").get() as { count: number }).count;
  const totalPlays = (db.prepare("SELECT COUNT(*) as count FROM activity_log WHERE action = 'listened_to'").get() as { count: number }).count;
  
  const topSeeker = db.prepare(`
    SELECT u.username, COUNT(r.id) as count
    FROM users u
    JOIN requests r ON u.id = r.user_id
    GROUP BY u.id
    ORDER BY count DESC
    LIMIT 1
  `).get() as { username: string; count: number } | null;

  return {
    totalUsers,
    totalRequests,
    totalPlays,
    topSeeker
  };
}
