import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { z } from "zod";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getStripe, getStripePriceId } from "@/lib/stripe";
import { absoluteUrl } from "@/lib/utils";

export const runtime = "nodejs";

const checkoutRequestSchema = z.object({
  plan: z.enum(["pro", "enterprise"]),
  billingCycle: z.enum(["monthly", "yearly"]),
  provider: z.enum(["stripe", "ecpay"]).default("stripe"),
  tenantSlug: z.string().min(2).max(64).optional()
});

export async function POST(request: Request) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  const parsed = checkoutRequestSchema.safeParse(await request.json());

  if (!parsed.success) {
    return NextResponse.json(
      { error: "付款參數格式不正確" },
      { status: 400 }
    );
  }

  const session = await getServerSession(authOptions);
  const tenant = process.env.DATABASE_URL
    ? await prisma.tenant.findFirst({
        where: {
          OR: [
            ...(session?.user.tenantId ? [{ id: session.user.tenantId }] : []),
            { slug: parsed.data.tenantSlug ?? "quantora" }
          ]
        }
      })
    : null;

  const tenantId = tenant?.id ?? session?.user.tenantId ?? "demo-tenant";
  const tenantSlug =
    tenant?.slug ?? session?.user.tenantSlug ?? parsed.data.tenantSlug ?? "quantora";

  if (parsed.data.provider === "ecpay") {
    // ECPay subscription checkout often uses a form-post flow. This Prototype
    // exposes the provider switch and invoice adapter while keeping local usage
    // frictionless when merchant credentials are unavailable.
    return NextResponse.json({
      mock: true,
      url: absoluteUrl(`/dashboard?checkout=ecpay-demo&tenant=${tenantSlug}`)
    });
  }

  const stripe = getStripe();
  const priceId = getStripePriceId(parsed.data.plan, parsed.data.billingCycle);

  if (!stripe || !priceId) {
    return NextResponse.json({
      mock: true,
      url: absoluteUrl(`/dashboard?checkout=stripe-demo&tenant=${tenantSlug}`)
    });
  }

  const checkoutSession = await stripe.checkout.sessions.create(
    {
      mode: "subscription",
      line_items: [
        {
          price: priceId,
          quantity: 1
        }
      ],
      customer: tenant?.stripeCustomerId ?? undefined,
      customer_email: tenant?.stripeCustomerId ? undefined : tenant?.billingEmail ?? undefined,
      client_reference_id: tenantId,
      tax_id_collection: {
        enabled: true
      },
      billing_address_collection: "required",
      allow_promotion_codes: true,
      subscription_data: {
        metadata: {
          tenantId,
          tenantSlug,
          plan: parsed.data.plan,
          billingCycle: parsed.data.billingCycle
        }
      },
      metadata: {
        tenantId,
        tenantSlug,
        plan: parsed.data.plan,
        billingCycle: parsed.data.billingCycle,
        requestId
      },
      success_url: absoluteUrl("/dashboard?checkout=success&session_id={CHECKOUT_SESSION_ID}"),
      cancel_url: absoluteUrl("/#pricing")
    },
    {
      // Idempotency prevents double session creation if the browser retries the
      // same request. It is not a substitute for webhook idempotency, which is
      // handled separately after Stripe confirms the payment event.
      idempotencyKey: `checkout:${tenantId}:${parsed.data.plan}:${parsed.data.billingCycle}:${requestId}`
    }
  );

  if (!checkoutSession.url) {
    return NextResponse.json(
      { error: "Stripe 未回傳付款網址" },
      { status: 502 }
    );
  }

  return NextResponse.json({
    url: checkoutSession.url
  });
}
