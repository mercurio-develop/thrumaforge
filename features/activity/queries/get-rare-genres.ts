import { getDb } from "@/lib/db";

export interface RareGenre {
  genre: string;
  count: number;
}

export function getRareGenres(limit: number = 3): RareGenre[] {
  const db = getDb();
  
  // We need to split genres by , or / and count them
  const result = db.prepare(`
    SELECT genre FROM albums WHERE genre IS NOT NULL AND genre != ''
  `).all() as { genre: string }[];
  
  const counts: Record<string, number> = {};
  for (const row of result) {
    const split = row.genre.split(/[,/]/).map(g => g.trim()).filter(Boolean);
    for (const g of split) {
      counts[g] = (counts[g] || 0) + 1;
    }
  }
  
  return Object.entries(counts)
    .map(([genre, count]) => ({ genre, count }))
    .sort((a, b) => a.count - b.count) // Rarest first
    .slice(0, limit);
}
