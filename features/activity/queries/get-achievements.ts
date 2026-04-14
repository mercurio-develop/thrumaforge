import { getDb } from "@/lib/db";

export interface Achievement {
  id: string;
  title: string;
  description: string;
  hero: string | null;
  heroClass: string | null;
  value: string | number;
}

export function getAchievements(): Achievement[] {
  const db = getDb();
  const achievements: Achievement[] = [];

  // 1. The First Incanter (First ever play logged)
  const firstPlay = db.prepare(`
    SELECT u.username, u.character_class, a.created_at
    FROM activity_log a
    JOIN users u ON a.user_id = u.id
    WHERE a.action = 'listened_to'
    ORDER BY a.created_at ASC
    LIMIT 1
  `).get() as any;

  if (firstPlay) {
    achievements.push({
      id: 'first_incanter',
      title: 'The First Incanter',
      description: 'The first hero to breathe life into the archives.',
      hero: firstPlay.username,
      heroClass: firstPlay.character_class,
      value: new Date(firstPlay.created_at).toLocaleDateString()
    });
  }

  // 2. Master of Whispers (Most requests fulfilled)
  const topManifested = db.prepare(`
    SELECT u.username, u.character_class, COUNT(r.id) as count
    FROM requests r
    JOIN users u ON r.user_id = u.id
    WHERE r.status = 'manifested'
    GROUP BY u.id
    ORDER BY count DESC
    LIMIT 1
  `).get() as any;

  if (topManifested && topManifested.count > 0) {
    achievements.push({
      id: 'master_whispers',
      title: 'Master of Whispers',
      description: 'The hero whose desires most often manifest.',
      hero: topManifested.username,
      heroClass: topManifested.character_class,
      value: `${topManifested.count} Manifestations`
    });
  }

  // 3. Chronicler of the Deep (Most comments/notes left)
  const topChronicler = db.prepare(`
    SELECT u.username, u.character_class, COUNT(c.id) as count
    FROM comments c
    JOIN users u ON c.user_id = u.id
    GROUP BY u.id
    ORDER BY count DESC
    LIMIT 1
  `).get() as any;

  if (topChronicler && topChronicler.count > 0) {
    achievements.push({
      id: 'chronicler',
      title: 'Chronicler of the Deep',
      description: 'The hero who has etched the most lore into the walls.',
      hero: topChronicler.username,
      heroClass: topChronicler.character_class,
      value: `${topChronicler.count} Notes`
    });
  }

  // 4. Grand Archivist (Most tracks added to playlists)
  const topArchivist = db.prepare(`
    SELECT u.username, u.character_class, COUNT(pt.id) as count
    FROM playlist_tracks pt
    JOIN users u ON pt.added_by_user_id = u.id
    GROUP BY u.id
    ORDER BY count DESC
    LIMIT 1
  `).get() as any;

  if (topArchivist && topArchivist.count > 0) {
    achievements.push({
      id: 'grand_archivist',
      title: 'Grand Archivist',
      description: 'Curator of the finest mixtapes in the dungeon.',
      hero: topArchivist.username,
      heroClass: topArchivist.character_class,
      value: `${topArchivist.count} Tracks`
    });
  }

  return achievements;
}
