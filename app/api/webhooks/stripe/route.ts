import { NextRequest, NextResponse } from "next/server";
import { getStripe, STRIPE_CONFIG } from "@/lib/stripe";
import { getDb } from "@/lib/db";
import { logActivity } from "@/features/activity/actions/log-activity";

export async function POST(req: NextRequest) {
  const stripe = getStripe();
  if (!stripe) return NextResponse.json({ error: "Stripe not configured" }, { status: 500 });

  const signature = req.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "Missing signature" }, { status: 400 });

  let event;
  try {
    const body = await req.text();
    event = stripe.webhooks.constructEvent(body, signature, STRIPE_CONFIG.webhookSecret || "");
  } catch (err: any) {
    console.error(`[WEBHOOK] Signature verification failed:`, err.message);
    return NextResponse.json({ error: "Webhook Error" }, { status: 400 });
  }

  const db = getDb();

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as any;
    const userId = parseInt(session.metadata.userId);
    const type = session.metadata.type; // 'offering' or 'tribute'

    if (!isNaN(userId)) {
      db.prepare(`
        UPDATE users 
        SET is_patron = 1, 
            patron_since = datetime('now'), 
            patron_tier = ?,
            stripe_customer_id = ?
        WHERE id = ?
      `).run(type === 'tribute' ? 'hero' : 'acolyte', session.customer, userId);

      // Log the deed
      const user = db.prepare("SELECT username FROM users WHERE id = ?").get(userId) as { username: string };
      const message = type === 'tribute' 
        ? "has ascended to the rank of Patron! (Monthly Tribute)"
        : "has offered a one-time tribute to the Forge Warden!";
      
      // Since we can't use getCurrentUser in webhook, we use a custom logging method or bypass
      db.prepare(
        "INSERT INTO activity_log (user_id, action, message) VALUES (?, ?, ?)"
      ).run(userId, 'patron_ascent', message);
    }
  }

  if (event.type === "customer.subscription.deleted") {
    const subscription = event.data.object as any;
    db.prepare(`
      UPDATE users SET is_patron = 0, patron_tier = NULL WHERE stripe_customer_id = ?
    `).run(subscription.customer);
  }

  return NextResponse.json({ received: true });
}
