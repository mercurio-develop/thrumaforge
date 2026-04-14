import { NextRequest, NextResponse } from "next/server";
import { getStripe, STRIPE_CONFIG } from "@/lib/stripe";
import { getCurrentUser } from "@/features/user/actions/get-current-user";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Identify yourself before offering tribute" }, { status: 401 });
  }

  const { type } = await req.json(); // 'offering' or 'tribute'
  const stripe = getStripe();

  if (!stripe) {
    return NextResponse.json({ error: "The golden vault is currently sealed" }, { status: 503 });
  }

  const priceId = type === 'tribute' 
    ? STRIPE_CONFIG.monthlyTributePriceId 
    : STRIPE_CONFIG.oneTimeOfferingPriceId;

  if (!priceId) {
    return NextResponse.json({ error: "Price point not found in the archives" }, { status: 400 });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  try {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: [{ price: priceId, quantity: 1 }],
      mode: type === 'tribute' ? "subscription" : "payment",
      success_url: `${appUrl}/?patron=success`,
      cancel_url: `${appUrl}/?patron=cancel`,
      customer_email: user.email || undefined,
      metadata: {
        userId: user.id.toString(),
        type: type,
      },
    });

    return NextResponse.json({ url: session.url });
  } catch (err: any) {
    console.error("[STRIPE] Checkout failed:", err);
    return NextResponse.json({ error: "Failed to forge the checkout session" }, { status: 500 });
  }
}
