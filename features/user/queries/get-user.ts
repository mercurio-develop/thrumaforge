import { getDb } from "@/lib/db";
import type { User } from "@/lib/types";

export function getUserById(id: number): User | null {
  const db = getDb();
  return db.prepare("SELECT * FROM users WHERE id = ?").get(id) as User | null;
}

export function getUserByUsername(username: string): User | null {
  const db = getDb();
  return db.prepare("SELECT * FROM users WHERE username = ?").get(username) as User | null;
}

export function createUser(data: {
  username: string;
  characterClass: string;
  race: string;
  isAnonymous: boolean;
}): User {
  const db = getDb();
  const result = db
    .prepare(
      `INSERT INTO users (username, character_class, race, is_anonymous)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(username) DO UPDATE SET
         character_class = excluded.character_class,
         race = excluded.race
       RETURNING *`
    )
    .get(data.username, data.characterClass, data.race, data.isAnonymous ? 1 : 0) as User;
  return result;
}
