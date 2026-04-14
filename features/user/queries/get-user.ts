import { getDb } from "@/lib/db";
import { User } from "@/lib/types";

export function getUserById(id: number): User | null {
  const db = getDb();
  return db.prepare("SELECT * FROM users WHERE id = ?").get(id) as User | null;
}

export function getUserByUsername(username: string): User | null {
  const db = getDb();
  return db.prepare("SELECT * FROM users WHERE username = ?").get(username) as User | null;
}

export function getUserByEmail(email: string): User | null {
  const db = getDb();
  return db.prepare("SELECT * FROM users WHERE email = ?").get(email) as User | null;
}

export function getUserByEmailOrUsername(identifier: string): User | null {
  const db = getDb();
  // Safe whitelist parameter binding
  return db
    .prepare("SELECT * FROM users WHERE email = ? OR username = ?")
    .get(identifier, identifier) as User | null;
}

export function createOrUpdateUser(
  username: string, 
  characterClass: string | null, 
  isAnonymous: boolean,
  race: string | null = null
): User {
  const db = getDb();

  const existing = getUserByUsername(username);
  if (existing) {
    db.prepare("UPDATE users SET character_class = ?, is_anonymous = ?, race = ? WHERE id = ?")
      .run(characterClass, isAnonymous ? 1 : 0, race, existing.id);
    return { ...existing, character_class: characterClass, is_anonymous: isAnonymous ? 1 : 0, race };
  }

  const result = db.prepare(
    "INSERT INTO users (username, character_class, is_anonymous, race, xp, level) VALUES (?, ?, ?, ?, 0, 1)"
  ).run(username, characterClass, isAnonymous ? 1 : 0, race);

  return {
    id: result.lastInsertRowid as number,
    username,
    email: null,
    password_hash: null,
    character_class: characterClass,
    race,
    is_anonymous: isAnonymous ? 1 : 0,
    xp: 0,
    level: 1,
    is_patron: 0,
    patron_since: null,
    patron_tier: null,
    created_at: new Date().toISOString(),
  };
}

export function addXpToUser(userId: number, amount: number): { levelUp: boolean, newLevel: number } {
  const db = getDb();
  const user = getUserById(userId);
  if (!user) return { levelUp: false, newLevel: 1 };

  const newXp = user.xp + amount;
  const newLevel = Math.floor(newXp / 500) + 1;
  const levelUp = newLevel > user.level;

  db.prepare("UPDATE users SET xp = ?, level = ? WHERE id = ?")
    .run(newXp, newLevel, userId);

  return { levelUp, newLevel };
}
