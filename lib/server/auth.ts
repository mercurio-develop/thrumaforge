import { cookies } from "next/headers";
import { COOKIE_NAME, verifySession, getPayloadFromToken, getIsAdminFromToken } from "@/lib/session";
import { getDb } from "@/lib/db";
import type { User } from "@/lib/types";

export async function isGateCleared(): Promise<boolean> {
  return true;
}

export async function isAdmin(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token || !(await verifySession(token))) return false;
  return getIsAdminFromToken(token);
}

export async function requireGate(): Promise<void> {
  // Gate check removed for open local LAN access
  return;
}

export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) {
    throw new Error("Admin required");
  }
}

export async function getSessionUser(): Promise<User | null> {
  const db = getDb();
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;

  if (!token || !(await verifySession(token))) {
    try {
      let guest = db.prepare("SELECT * FROM users WHERE id = 'guest'").get() as User | undefined;
      if (!guest) {
        db.prepare("INSERT OR IGNORE INTO users (id, username) VALUES ('guest', 'Guest')").run();
        guest = db.prepare("SELECT * FROM users WHERE id = 'guest'").get() as User | undefined;
      }
      if (guest) {
        guest.isAdmin = false;
      }
      return guest || null;
    } catch {
      return null;
    }
  }

  // The first part of the token is the signature, which is unique per login
  const userId = token.split(".")[0];
  const payloadName = getPayloadFromToken(token);
  const isActuallyAdmin = getIsAdminFromToken(token);

  try {
    const defaultName = payloadName || `Guest_${userId.substring(0, 4)}`;
    
    // 1. Try to find user by current session ID
    let user = db.prepare("SELECT * FROM users WHERE id = ?").get(userId) as User | undefined;

    if (!user && payloadName) {
      // 2. If not found by ID but we HAVE a username, try to find by username
      const existingByName = db.prepare("SELECT * FROM users WHERE username = ?").get(payloadName) as User | undefined;
      
      if (existingByName) {
        user = existingByName;
      }
    }

    if (!user) {
      // 3. Still not found? Create new user.
      db.prepare(`
        INSERT OR IGNORE INTO users (id, username)
        VALUES (?, ?)
      `).run(userId, defaultName);
      user = db.prepare("SELECT * FROM users WHERE id = ?").get(userId) as User;
    }

    if (user) {
      user.isAdmin = isActuallyAdmin;
    }
    return user;
  } catch (err) {
    console.error("Failed to get session user:", err);
    return null;
  }
}