import { getDb } from "@/lib/db";

export const XP_REWARDS = {
  comment:    5,
  vote:       3,
  request:    10,
  badge_tag:  10,
} as const;

export type XpAction = keyof typeof XP_REWARDS;

export const LEVEL_THRESHOLDS = [0, 100, 300, 700, 1500] as const;

export const LEVEL_TITLES: Record<number, string> = {
  1: "Initiate",
  2: "Wanderer",
  3: "Champion",
  4: "Lorekeeper",
  5: "Legend",
};

export function getLevelFromXp(xp: number): number {
  let level = 1;
  for (let i = 0; i < LEVEL_THRESHOLDS.length; i++) {
    if (xp >= LEVEL_THRESHOLDS[i]) level = i + 1;
  }
  return level;
}

export function grantXp(userId: number, action: XpAction): void {
  const db = getDb();
  const amount = XP_REWARDS[action];

  const user = db
    .prepare("SELECT xp, level FROM users WHERE id = ?")
    .get(userId) as { xp: number; level: number } | undefined;

  if (!user) return;

  const newXp = (user.xp ?? 0) + amount;
  const newLevel = getLevelFromXp(newXp);

  db.prepare("UPDATE users SET xp = ?, level = ? WHERE id = ?").run(newXp, newLevel, userId);
}
