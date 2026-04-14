/**
 * The mail-ravens of Thrumaforge require a secret key to fly.
 * If no key is provided in the ancient .env scrolls, they remain silent.
 * We use dynamic imports to prevent top-level evaluation of the Resend library.
 */

const FROM = process.env.RESEND_FROM_EMAIL ?? "forge@thrumaforge.local";
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export async function sendPasswordResetEmail(email: string, token: string): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || apiKey === "undefined") {
    console.warn("[MAIL] Skipping password reset email: RESEND_API_KEY not set.");
    return;
  }

  try {
    const { Resend } = await import("resend");
    const resend = new Resend(apiKey);
    const resetUrl = `${APP_URL}/reset-password?token=${token}`;
    
    await resend.emails.send({
      from: FROM,
      to: email,
      subject: "Reset your Thrumaforge password",
      html: `
        <div style="font-family:monospace;max-width:480px;margin:0 auto;padding:32px">
          <h2 style="font-size:20px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em">
            Password Reset — Thrumaforge
          </h2>
          <p style="color:#666;font-size:13px">
            A reset was requested for your dungeon identity. Click below to forge a new password.
            This link expires in 1 hour.
          </p>
          <a href="${resetUrl}"
             style="display:inline-block;margin-top:16px;padding:12px 24px;background:#000;color:#fff;
                    text-decoration:none;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;font-size:11px;border-radius:8px">
            Reset Password
          </a>
          <p style="margin-top:24px;color:#999;font-size:11px">
            If you didn't request this, ignore this scroll.
          </p>
        </div>
      `,
    });
  } catch (err) {
    console.error("[MAIL] Failed to send password reset email:", err);
  }
}

export async function sendPatronWelcomeEmail(email: string, username: string): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || apiKey === "undefined") {
    console.warn("[MAIL] Skipping welcome email: RESEND_API_KEY not set.");
    return;
  }

  try {
    const { Resend } = await import("resend");
    const resend = new Resend(apiKey);
    
    await resend.emails.send({
      from: FROM,
      to: email,
      subject: "Welcome, Patron of the Forge",
      html: `
        <div style="font-family:monospace;max-width:480px;margin:0 auto;padding:32px">
          <h2 style="font-size:20px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em">
            Hail, ${username}
          </h2>
          <p style="color:#666;font-size:13px">
            Your offering has been received. You are now a Patron of Thrumaforge.
            Exclusive races and flair have been unlocked in your dungeon identity.
          </p>
          <a href="${APP_URL}"
             style="display:inline-block;margin-top:16px;padding:12px 24px;background:#000;color:#fff;
                    text-decoration:none;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;font-size:11px;border-radius:8px">
            Enter the Forge
          </a>
        </div>
      `,
    });
  } catch (err) {
    console.error("[MAIL] Failed to send welcome email:", err);
  }
}
