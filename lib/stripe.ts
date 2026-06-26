import Stripe from "stripe";

import type { BillingCycle, PlanKey } from "@/lib/types";

let stripeClient: Stripe | null = null;

export function getStripe() {
  if (!process.env.STRIPE_SECRET_KEY) {
    return null;
  }

  if (!stripeClient) {
    stripeClient = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2024-06-20",
      typescript: true
    });
  }

  return stripeClient;
}

export function getStripePriceId(plan: PlanKey, cycle: BillingCycle) {
  const key = `STRIPE_PRICE_${plan.toUpperCase()}_${cycle.toUpperCase()}`;
  return process.env[key];
}
