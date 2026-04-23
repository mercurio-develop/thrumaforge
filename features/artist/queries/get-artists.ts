import { getDb } from "@/lib/db";

export interface ArtistSummary {
  id: number;
  name: string;
  play_count: number;
  album_count: number;
  cover_album_id: number | null;
  thumbnail_path: string | null;
  cover_path?: string | null;
}

export function getAvailableLetters(format?: string, genre?: string): string[] {
  const db = getDb();
  let whereConditions: string[] = [];
  const params: (string | number)[] = [];

  if (format === "flac") whereConditions.push("a.is_flac = 1");
  else if (format === "mixed") whereConditions.push("a.is_flac = 0");

  if (genre && genre.trim()) {
    whereConditions.push("a.genre LIKE ? ESCAPE '\\'");
    params.push(`%${genre.trim().replace(/[%_\\]/g, "\\$&")}%`);
  }

  const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(" AND ")}` : "";

  const result = db.prepare(`
    SELECT DISTINCT SUBSTR(UPPER(ar.name), 1, 1) as letter
    FROM artists ar
    LEFT JOIN albums a ON a.artist_id = ar.id
    ${whereClause}
  `).all(...params) as { letter: string }[];

  const letters = new Set<string>();
  for (const row of result) {
    const l = row.letter;
    if (l && /[A-Z]/.test(l)) {
      letters.add(l);
    } else if (l) {
      letters.add("#");
    }
  }

  return Array.from(letters).sort((a, b) => {
    if (a === "#") return -1;
    if (b === "#") return 1;
    return a.localeCompare(b);
  });
}

export function getAvailableGenres(): string[] {
  const db = getDb();
  const result = db.prepare(`
    SELECT DISTINCT genre FROM albums WHERE genre IS NOT NULL AND genre != ''
  `).all() as { genre: string }[];
  
  const genres = new Set<string>();
  for (const row of result) {
    const split = row.genre.split(/[,/]/).map(g => g.trim()).filter(Boolean);
    split.forEach(g => genres.add(g));
  }
  return Array.from(genres).sort();
}

export function getArtists(
  q?: string, 
  limit: number = 50, 
  offset: number = 0, 
  format?: string, 
  startAt?: string,
  sort: string = "name_asc",
  genre?: string
): { artists: ArtistSummary[], total: number } {
  const db = getDb();

  let whereConditions: string[] = [];
  const params: (string | number)[] = [];

  if (q && q.trim()) {
    const escaped = q.trim().replace(/[%_\\]/g, "\\$&");
    whereConditions.push("ar.name LIKE ? ESCAPE '\\'");
    params.push(`%${escaped}%`);
  }

  if (startAt && startAt.trim()) {
    if (startAt === "#") {
      whereConditions.push("SUBSTR(UPPER(ar.name), 1, 1) < 'A' OR SUBSTR(UPPER(ar.name), 1, 1) > 'Z'");
    } else {
      whereConditions.push("ar.name >= ?");
      params.push(startAt.trim());
    }
  }

  if (format === "flac") {
    whereConditions.push("a.is_flac = 1");
  } else if (format === "mixed") {
    whereConditions.push("a.is_flac = 0");
  }

  if (genre && genre.trim()) {
    whereConditions.push("a.genre LIKE ? ESCAPE '\\'");
    params.push(`%${genre.trim().replace(/[%_\\]/g, "\\$&")}%`);
  }

  const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(" AND ")}` : "";

  let orderBy = "ar.name ASC";
  if (sort === "name_desc") orderBy = "ar.name DESC";
  else if (sort === "albums_desc") orderBy = "album_count DESC, ar.name ASC";
  else if (sort === "plays_desc") orderBy = "play_count DESC, ar.name ASC";
  else if (sort === "recent") orderBy = "MAX(a.id) DESC, ar.name ASC";

  const artists = db
    .prepare(
      `SELECT
         ar.id,
         ar.name,
         ar.thumbnail_path,
         ar.play_count,
         COUNT(a.id) AS album_count,
         MAX(a.id) AS cover_album_id,
         (SELECT cover_path FROM albums WHERE artist_id = ar.id ORDER BY id DESC LIMIT 1) AS cover_path
       FROM artists ar
       LEFT JOIN albums a ON a.artist_id = ar.id
       ${whereClause}
       GROUP BY ar.id
       ORDER BY ${orderBy}
       LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset) as ArtistSummary[];

  const { total } = db
    .prepare(
      `SELECT COUNT(DISTINCT ar.id) AS total
       FROM artists ar
       LEFT JOIN albums a ON a.artist_id = ar.id
       ${whereClause}`
    )
    .get(...params) as { total: number };

  return { artists, total };
}
