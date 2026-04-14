import { createHmac, timingSafeEqual } from "crypto";

const SESSION_VALUE = "thrumaforge-session-v1";
const SESSION_VERSION = "1"; // Increment this to force logout all users

export const COOKIE_NAME = "sv_session";
export const USER_COOKIE_NAME = "tf_user";
export const LOCALE_COOKIE_NAME = "tf_locale";
export const COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export function signSession(): string {
  const secret = process.env.APP_SECRET;
  if (!secret) throw new Error("APP_SECRET not set");
  return createHmac("sha256", secret).update(`${SESSION_VALUE}:${SESSION_VERSION}`).digest("hex");
}

export function signUserSession(userId: number): string {
  const secret = process.env.APP_SECRET;
  if (!secret) throw new Error("APP_SECRET not set");
  return createHmac("sha256", secret).update(`user-${userId}:${SESSION_VERSION}`).digest("hex");
}

export function verifyUserSession(userId: number, token: string): boolean {
  try {
    const expected = signUserSession(userId);
    const a = Buffer.from(token);
    const b = Buffer.from(expected);
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function verifySession(token: string): boolean {
  try {
    const expected = signSession();
    const a = Buffer.from(token);
    const b = Buffer.from(expected);
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function verifyPassword(input: string): boolean {
  const password = process.env.APP_PASSWORD || "123";
  try {
    const a = Buffer.from(input);
    const b = Buffer.from(password);
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}
