const SESSION_VALUE = "thrumaforge-session-v2";
const SESSION_VERSION = "2";
export const COOKIE_NAME = "sv_session";
export const COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

async function getHmacKey(secret: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export async function signSession(payload: string = "", isAdmin: boolean = false): Promise<string> {
  const secret = process.env.APP_SECRET;
  if (!secret) throw new Error("APP_SECRET not set");
  
  const salt = crypto.randomUUID();
  const key = await getHmacKey(secret);
  const enc = new TextEncoder();
  const adminFlag = isAdmin ? "1" : "0";
  
  const signature = await crypto.subtle.sign(
    "HMAC", 
    key, 
    enc.encode(`${SESSION_VALUE}:${SESSION_VERSION}:${salt}:${payload}:${adminFlag}`)
  );
  
  const hash = Array.from(new Uint8Array(signature))
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");
    
  return `${hash}.${salt}.${Buffer.from(payload).toString("base64")}.${adminFlag}`;
}

export async function verifySession(token: string): Promise<boolean> {
  try {
    const secret = process.env.APP_SECRET;
    if (!secret) return false;

    // Support new 4-part format with admin flag
    if (token.includes(".")) {
      const parts = token.split(".");
      if (parts.length < 3) return false;
      
      // Handle both 3-part (old) and 4-part (new) tokens
      const [hash, salt, b64Payload, adminFlag = "0"] = parts;
      const payload = Buffer.from(b64Payload, "base64").toString();
      
      const key = await getHmacKey(secret);
      const enc = new TextEncoder();
      
      const signature = await crypto.subtle.sign(
        "HMAC", 
        key, 
        enc.encode(`${SESSION_VALUE}:${SESSION_VERSION}:${salt}:${payload}:${adminFlag}`)
      );
      
      const expected = Array.from(new Uint8Array(signature))
        .map(b => b.toString(16).padStart(2, "0"))
        .join("");
        
      if (hash === expected) return true;

      // Fallback for transition: check without adminFlag if parts.length === 3
      if (parts.length === 3) {
        const sig3 = await crypto.subtle.sign(
          "HMAC", 
          key, 
          enc.encode(`${SESSION_VALUE}:${SESSION_VERSION}:${salt}:${payload}`)
        );
        const exp3 = Array.from(new Uint8Array(sig3)).map(b => b.toString(16).padStart(2, "0")).join("");
        return hash === exp3;
      }
      return false;
    }

    // Fallback for old 1-part format (hex hash)
    const key = await getHmacKey(secret);
    const enc = new TextEncoder();
    const signature = await crypto.subtle.sign(
      "HMAC",
      key,
      enc.encode("thrumaforge-session-v1:1")
    );
    const oldExpected = Array.from(new Uint8Array(signature))
      .map(b => b.toString(16).padStart(2, "0"))
      .join("");
      
    return token === oldExpected;
  } catch {
    return false;
  }
}

export function getPayloadFromToken(token: string): string {
  try {
    const parts = token.split(".");
    if (parts.length < 3) return "";
    return Buffer.from(parts[2], "base64").toString();
  } catch {
    return "";
  }
}

export function getIsAdminFromToken(token: string): boolean {
  try {
    const parts = token.split(".");
    if (parts.length !== 4) return false;
    return parts[3] === "1";
  } catch {
    return false;
  }
}

export function verifyPassword(input: string): boolean {
  const password = process.env.APP_PASSWORD;
  if (!password) return false;
  return input === password;
}

export function verifyAdminPassword(input: string): boolean {
  // Security lock: Admin mode is strictly disabled in production
  if (process.env.NODE_ENV === "production") return false;
  
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return false;
  return input === password;
}
