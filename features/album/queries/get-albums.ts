import { getDb } from "@/lib/db";
import type { Album } from "@/lib/types";
import { PAGE_SIZE } from "@/lib/constants";

function baseWhere(q?: string) {
  if (q && q.trim()) {
    const escaped = q.trim().replace(/[%_\\]/g, "\\$&");
    return { like: `%${escaped}%`, filtered: true };
  }
  return { like: null, filtered: false };
}

export function getAlbums(
  q?: string,
  limit = PAGE_SIZE,
  offset = 0,
  format?: string // "flac" | "mp3"
): { albums: Album[]; total: number } {
  const db = getDb();
  const { like, filtered } = baseWhere(q);

  let whereClause = "";
  const params: any[] = [];

  if (filtered && like) {
    whereClause = "(a.title LIKE ? ESCAPE '\\' OR ar.name LIKE ? ESCAPE '\\')";
    params.push(like, like);
  }

  if (format === "flac") {
    whereClause = whereClause ? `${whereClause} AND a.is_flac = 1` : "a.is_flac = 1";
  } else if (format === "mp3") {
    whereClause = whereClause ? `${whereClause} AND a.is_flac = 0` : "a.is_flac = 0";
  }

  const baseQuery = `
    FROM albums a
    JOIN artists ar ON ar.id = a.artist_id
    ${whereClause ? `WHERE ${whereClause}` : ""}
  `;

  const albums = db
    .prepare(
      `SELECT a.*, ar.name AS artist_name
       ${baseQuery}
       ORDER BY ar.name, a.year DESC, a.title
       LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset) as Album[];

  const { total } = db
    .prepare(`SELECT COUNT(*) AS total ${baseQuery}`)
    .get(...params) as { total: number };

  return { albums, total };
}
