"use server";

import { hash } from "argon2";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db";
import { getUserByEmail, getUserByUsername } from "../queries/get-user";
import { signUserSession, USER_COOKIE_NAME, COOKIE_MAX_AGE } from "@/lib/session";
import { RACE_MAP, PATRON_RACES } from "@/lib/races";
import { sendPatronWelcomeEmail } from "@/lib/email";
import type { User } from "@/lib/types";

export async function register(
  username: string,
  email: string,
  password: string,
  race: string,
  characterClass: string | null
): Promise<User> {
  console.log(`[AUTH] Registering hero: ${username} (${email}), Race: ${race}, Class: ${characterClass}`);
  
  if (!username?.trim()) throw new Error("Username required");
  if (!email?.trim()) throw new Error("Email required");
  if (!password || password.length < 8) throw new Error("Password must be at least 8 characters");
  if (!RACE_MAP[race]) throw new Error("Invalid ancestry selection");

  const db = getDb();
  
  // Check for existing hero accounts
  const existingEmail = getUserByEmail(email.trim().toLowerCase());
  if (existingEmail) throw new Error("This email is already bound to another soul");
  
  const existingName = getUserByUsername(username.trim());
  if (existingName && !existingName.is_anonymous) throw new Error("This alias is already taken by an Ascended Hero");

  // Get current session identity (if any) to upgrade it
  const cookieStore = await cookies();
  const currentIdentity = cookieStore.get(USER_COOKIE_NAME)?.value;
  let shadowId: number | null = null;

  if (currentIdentity) {
    const [idStr] = currentIdentity.split(":");
    shadowId = parseInt(idStr);
  }

  const passwordHash = await hash(password);
  
  try {
    let userId: number;

    if (shadowId && existingName?.id === shadowId) {
      // Upgrade existing shadow record
      db.prepare(`
        UPDATE users 
        SET username = ?, email = ?, password_hash = ?, character_class = ?, race = ?, is_anonymous = 0 
        WHERE id = ?
      `).run(username.trim(), email.trim().toLowerCase(), passwordHash, characterClass, race, shadowId);
      userId = shadowId;
      console.log(`[AUTH] Shadow ${userId} ascended to Hero status`);
    } else {
      // Create new record
      const result = db.prepare(`
        INSERT INTO users (username, email, password_hash, character_class, race, is_anonymous)
        VALUES (?, ?, ?, ?, ?, 0)
      `).run(username.trim(), email.trim().toLowerCase(), passwordHash, characterClass, race);
      userId = result.lastInsertRowid as number;
      console.log(`[AUTH] New hero created with ID: ${userId}`);
    }

    const token = signUserSession(userId);
    cookieStore.set(USER_COOKIE_NAME, `${userId}:${token}`, {
      httpOnly: true,
      maxAge: COOKIE_MAX_AGE,
      path: "/",
      sameSite: "lax",
    });

    // Fire-and-forget welcome email
    sendPatronWelcomeEmail(email.trim().toLowerCase(), username.trim()).catch(() => {});

    return db.prepare("SELECT * FROM users WHERE id = ?").get(userId) as User;
  } catch (err: any) {
    console.error(`[AUTH] Registration failed:`, err.message);
    if (err.message.includes("UNIQUE constraint failed")) {
      throw new Error("This alias or email is already claimed in the archives");
    }
    throw new Error(`The archives refused your registration: ${err.message}`);
  }
}
