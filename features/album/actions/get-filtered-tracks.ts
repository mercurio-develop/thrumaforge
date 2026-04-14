"use server";

import { getDb } from "@/lib/db";
import type { Track } from "@/lib/db";

export async function getFilteredTracksAction(q?: string, format?: string) {
  const db = getDb();
  let query = `
    SELECT t.* FROM tracks t
    JOIN albums a ON t.album_id = a.id
    JOIN artists ar ON a.artist_id = ar.id
    WHERE t.title NOT LIKE '._%'
  `;
  const params: any[] = [];

  if (q) {
    query += " AND (a.title LIKE ? OR ar.name LIKE ?)";
    params.push(`%${q}%`, `%${q}%`);
  }

  if (format) {
    if (format.toLowerCase() === "flac") {
      query += " AND t.format = 'flac'";
    } else if (format.toLowerCase() === "mp3") {
      query += " AND t.format = 'mp3'";
    }
  }

  query += " ORDER BY ar.name ASC, a.year ASC, a.title ASC, t.track_no ASC";

  return db.prepare(query).all(...params) as Track[];
}
