import { getDb } from "@/lib/db";
import type { Artist } from "@/lib/types";

export function getArtist(id: number): Artist | null {
  const db = getDb();
  return (
    (db.prepare("SELECT * FROM artists WHERE id = ?").get(id) as Artist | undefined) ?? null
  );
}
