import Stripe from "stripe";

/**
 * The golden vault of Stripe requires a secret key to open.
 * If no key is provided in the ancient .env scrolls, the system remains dormant.
 */
export const getStripe = () => {
  const apiKey = process.env.STRIPE_SECRET_KEY;
  if (!apiKey) return null;
  return new Stripe(apiKey);
};

export const STRIPE_CONFIG = {
  monthlyTributePriceId: process.env.STRIPE_MONTHLY_PRICE_ID,
  oneTimeOfferingPriceId: process.env.STRIPE_ONE_TIME_PRICE_ID,
  webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
};
