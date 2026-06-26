import {
  BillingCycle,
  InvoiceBuyerType,
  InvoiceStatus,
  PaymentEventStatus,
  PaymentProvider,
  Prisma,
  SubscriptionPlan,
  SubscriptionStatus,
  TenantStatus
} from "@prisma/client";
import { NextResponse } from "next/server";
import Stripe from "stripe";

import { issueInvoiceForPayment } from "@/lib/invoice";
import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe";

export const runtime = "nodejs";

function isUniqueConstraintError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "P2002"
  );
}

function extractStripeId(
  value: string | { id?: string } | null | undefined
): string | null {
  if (!value) {
    return null;
  }
  return typeof value === "string" ? value : value.id ?? null;
}

function toJsonValue(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value ?? null)) as Prisma.InputJsonValue;
}

function mapStripeSubscriptionStatus(status?: Stripe.Subscription.Status) {
  switch (status) {
    case "active":
      return SubscriptionStatus.ACTIVE;
    case "trialing":
      return SubscriptionStatus.TRIALING;
    case "past_due":
      return SubscriptionStatus.PAST_DUE;
    case "canceled":
      return SubscriptionStatus.CANCELED;
    case "unpaid":
      return SubscriptionStatus.UNPAID;
    default:
      return SubscriptionStatus.INCOMPLETE;
  }
}

async function reserveEvent(event: Stripe.Event) {
  try {
    await prisma.paymentEvent.create({
      data: {
        provider: PaymentProvider.STRIPE,
        eventId: event.id,
        eventType: event.type,
        status: PaymentEventStatus.PROCESSING,
        payload: toJsonValue(event)
      }
    });
    return { shouldProcess: true, duplicate: false };
  } catch (error) {
    if (!isUniqueConstraintError(error)) {
      throw error;
    }

    const existing = await prisma.paymentEvent.findUnique({
      where: { eventId: event.id }
    });

    if (existing?.status === PaymentEventStatus.PROCESSED) {
      return { shouldProcess: false, duplicate: true };
    }

    await prisma.paymentEvent.update({
      where: { eventId: event.id },
      data: {
        status: PaymentEventStatus.PROCESSING,
        attempts: { increment: 1 },
        failureReason: null
      }
    });

    return { shouldProcess: true, duplicate: true };
  }
}

async function markEventProcessed(eventId: string) {
  await prisma.paymentEvent.update({
    where: { eventId },
    data: {
      status: PaymentEventStatus.PROCESSED,
      processedAt: new Date(),
      failureReason: null
    }
  });
}

async function markEventFailed(eventId: string, error: unknown) {
  await prisma.paymentEvent.update({
    where: { eventId },
    data: {
      status: PaymentEventStatus.FAILED,
      failureReason:
        error instanceof Error ? error.message.slice(0, 500) : "Unknown webhook error"
    }
  });
}

async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  const tenantId = session.metadata?.tenantId ?? session.client_reference_id;
  if (!tenantId) {
    return;
  }

  const stripeSubscriptionId = extractStripeId(session.subscription);
  const stripeCustomerId = extractStripeId(session.customer);
  const plan =
    session.metadata?.plan === "enterprise"
      ? SubscriptionPlan.ENTERPRISE
      : SubscriptionPlan.PRO;
  const billingCycle =
    session.metadata?.billingCycle === "yearly"
      ? BillingCycle.YEARLY
      : BillingCycle.MONTHLY;

  await prisma.tenant.update({
    where: { id: tenantId },
    data: {
      status: TenantStatus.ACTIVE,
      stripeCustomerId: stripeCustomerId ?? undefined
    }
  });

  if (!stripeSubscriptionId) {
    return;
  }

  await prisma.subscription.upsert({
    where: { stripeSubscriptionId },
    update: {
      plan,
      billingCycle,
      status: SubscriptionStatus.ACTIVE
    },
    create: {
      tenantId,
      provider: PaymentProvider.STRIPE,
      stripeSubscriptionId,
      stripePriceId: session.metadata?.priceId,
      plan,
      billingCycle,
      status: SubscriptionStatus.ACTIVE
    }
  });
}

async function handleSubscriptionDeleted(subscription: Stripe.Subscription) {
  await prisma.subscription.updateMany({
    where: { stripeSubscriptionId: subscription.id },
    data: {
      status: SubscriptionStatus.CANCELED,
      cancelAtPeriodEnd: false
    }
  });
}

function readInvoiceSubscriptionId(invoice: Stripe.Invoice) {
  const unsafeInvoice = invoice as unknown as {
    subscription?: string | { id?: string } | null;
    parent?: {
      subscription_details?: {
        subscription?: string | { id?: string } | null;
      };
    };
  };

  return (
    extractStripeId(unsafeInvoice.subscription) ??
    extractStripeId(unsafeInvoice.parent?.subscription_details?.subscription)
  );
}

function readInvoiceTaxId(invoice: Stripe.Invoice) {
  const unsafeInvoice = invoice as unknown as {
    customer_tax_ids?: Array<{ value?: string | null }> | null;
  };
  return unsafeInvoice.customer_tax_ids?.[0]?.value ?? null;
}

async function handleInvoicePaymentSucceeded(invoice: Stripe.Invoice) {
  const stripeSubscriptionId = readInvoiceSubscriptionId(invoice);
  if (!stripeSubscriptionId) {
    return;
  }

  const subscription = await prisma.subscription.findUnique({
    where: { stripeSubscriptionId },
    include: { tenant: true }
  });

  if (!subscription) {
    return;
  }

  const existingInvoice = await prisma.invoice.findUnique({
    where: { providerPaymentId: invoice.id }
  });
  if (existingInvoice?.status === InvoiceStatus.ISSUED) {
    return;
  }

  const amount = invoice.amount_paid ?? invoice.amount_due ?? 0;
  const buyerTaxId = readInvoiceTaxId(invoice) ?? subscription.tenant.taxId;
  const buyerEmail = invoice.customer_email ?? subscription.tenant.billingEmail;
  const buyerName = invoice.customer_name ?? subscription.tenant.invoiceTitle;

  const localInvoice = existingInvoice
    ? await prisma.invoice.update({
        where: { id: existingInvoice.id },
        data: {
          status: InvoiceStatus.ISSUING,
          amount,
          buyerEmail,
          buyerName,
          buyerTaxId
        }
      })
    : await prisma.invoice.create({
        data: {
          tenantId: subscription.tenantId,
          subscriptionId: subscription.id,
          provider: PaymentProvider.STRIPE,
          buyerType: buyerTaxId ? InvoiceBuyerType.B2B : InvoiceBuyerType.B2C,
          status: InvoiceStatus.ISSUING,
          currency: invoice.currency.toUpperCase(),
          amount,
          buyerEmail,
          buyerName,
          buyerTaxId,
          providerPaymentId: invoice.id,
          metadata: toJsonValue(invoice)
        }
      });

  try {
    const issued = await issueInvoiceForPayment({
      invoiceId: localInvoice.id,
      buyerEmail,
      buyerName,
      buyerTaxId,
      amount: localInvoice.amount,
      taxAmount: localInvoice.taxAmount
    });

    await prisma.invoice.update({
      where: { id: localInvoice.id },
      data: {
        status: InvoiceStatus.ISSUED,
        providerInvoiceNumber: issued.providerInvoiceNumber,
        issuedAt: new Date(),
        metadata: toJsonValue({
          stripeInvoiceId: invoice.id,
          invoiceProviderResponse: issued.rawResponse
        })
      }
    });
  } catch (error) {
    await prisma.invoice.update({
      where: { id: localInvoice.id },
      data: {
        status: InvoiceStatus.ISSUING_FAILED,
        failureReason:
          error instanceof Error ? error.message.slice(0, 500) : "Invoice provider failed"
      }
    });
    throw error;
  }
}

async function processStripeEvent(event: Stripe.Event) {
  switch (event.type) {
    case "checkout.session.completed":
      await handleCheckoutCompleted(event.data.object as Stripe.Checkout.Session);
      return;
    case "invoice.payment_succeeded":
      await handleInvoicePaymentSucceeded(event.data.object as Stripe.Invoice);
      return;
    case "customer.subscription.deleted":
      await handleSubscriptionDeleted(event.data.object as Stripe.Subscription);
      return;
    default:
      return;
  }
}

export async function POST(request: Request) {
  const stripe = getStripe();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");

  if (!stripe || !webhookSecret || !signature) {
    return NextResponse.json(
      { error: "Stripe webhook is not configured" },
      { status: 500 }
    );
  }

  const rawBody = await request.text();
  let event: Stripe.Event;

  try {
    // Signature validation must happen on the raw request body. Parsing JSON
    // before this line would change the payload and break replay protection.
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch {
    return NextResponse.json(
      { error: "Invalid Stripe signature" },
      { status: 400 }
    );
  }

  const reservation = await reserveEvent(event);
  if (!reservation.shouldProcess) {
    return NextResponse.json({ received: true, duplicate: true });
  }

  try {
    await processStripeEvent(event);
    await markEventProcessed(event.id);
    return NextResponse.json({ received: true });
  } catch (error) {
    await markEventFailed(event.id, error);
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}
