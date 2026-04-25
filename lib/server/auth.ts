import { cookies } from "next/headers";
import { COOKIE_NAME, verifySession, getPayloadFromToken, getIsAdminFromToken } from "@/lib/session";
import { getDb } from "@/lib/db";
import type { User } from "@/lib/types";

export async function isGateCleared(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  return token ? await verifySession(token) : false;
}

export async function isAdmin(): Promise<boolean> {
  if (process.env.NODE_ENV === "production") return false;
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token || !(await verifySession(token))) return false;
  return getIsAdminFromToken(token);
}

export async function requireGate(): Promise<void> {
  if (!(await isGateCleared())) {
    throw new Error("Gate not cleared");
  }
}

export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) {
    throw new Error("Admin required");
  }
}

export async function getSessionUser(): Promise<User | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token || !(await verifySession(token))) return null;

  const db = getDb();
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
        // FOUND! Migrate them: Update their ID to the current session ID
        // This keeps all their 'requests' and 'activity_log' linked because they use foreign keys to users(id)
        // Wait, 'requests' table has 'user_id' which references 'users(id)'.
        // If we change the primary key 'id' in 'users', we need to update references too, 
        // OR we just use the OLD ID from the database for the rest of the app.
        
        // Let's use the stable ID from the database if we found them by name.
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
      user.isAdmin = process.env.NODE_ENV === "production" ? false : isActuallyAdmin;
    }
    return user;
  } catch (err) {
    console.error("Failed to get session user:", err);
    return null;
  }
}