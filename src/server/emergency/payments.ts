import "server-only";
import Stripe from "stripe";
import { eq } from "drizzle-orm";
import { db, careGivers } from "@/server/db/schema";
import { isProduction } from "./env";

/**
 * Stripe Connect (Express) wrapper.
 *
 * Money flow: the family pays through Stripe Checkout with `capture_method: manual`, which puts
 * a hold on the card. Capturing the PaymentIntent charges the card, and because it's a
 * destination charge with no application fee, the full amount goes to the caregiver's
 * connected account.
 *
 * Without STRIPE_SECRET_KEY, payments run in "dev mode": no card is held, and capture/release
 * are no-ops. That's refused on the production deployment.
 */
let client: Stripe | null = null;

export function paymentsEnabled() {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export function assertPaymentsUsable() {
  if (!paymentsEnabled() && isProduction) {
    throw new Error("Emergency booking payments are not configured yet.");
  }
}

export function stripe(): Stripe {
  if (!process.env.STRIPE_SECRET_KEY) throw new Error("STRIPE_SECRET_KEY is not set");
  client ??= new Stripe(process.env.STRIPE_SECRET_KEY);
  return client;
}

export async function createConnectOnboardingLink(params: {
  existingAccountId: string | null;
  email?: string;
  returnUrl: string;
  refreshUrl: string;
}) {
  const s = stripe();
  const accountId =
    params.existingAccountId ??
    (
      await s.accounts.create({
        type: "express",
        country: "US",
        email: params.email,
        capabilities: { transfers: { requested: true } },
        business_type: "individual",
      })
    ).id;
  const link = await s.accountLinks.create({
    account: accountId,
    type: "account_onboarding",
    return_url: params.returnUrl,
    refresh_url: params.refreshUrl,
  });
  return { accountId, url: link.url };
}

export async function getPayoutsEnabled(accountId: string) {
  const account = await stripe().accounts.retrieve(accountId);
  return accountPayoutsEnabled(account);
}

/** Pulls payout status from Stripe for a caregiver's connected account (the webhook also does this). */
export async function syncPayoutStatus(caregiver: { id: number; stripeAccountId: string | null }) {
  if (!caregiver.stripeAccountId || !paymentsEnabled()) return false;
  const enabled = await getPayoutsEnabled(caregiver.stripeAccountId);
  await db.update(careGivers).set({ payoutsEnabled: enabled }).where(eq(careGivers.id, caregiver.id));
  return enabled;
}

export function accountPayoutsEnabled(account: Stripe.Account) {
  return Boolean(account.payouts_enabled && account.capabilities?.transfers === "active");
}

export async function createHoldCheckout(params: {
  bookingId: number;
  amountCents: number;
  caregiverStripeAccountId: string;
  description: string;
  customerEmail?: string;
  successUrl: string;
  cancelUrl: string;
  expiresInMinutes: number;
}) {
  return stripe().checkout.sessions.create({
    mode: "payment",
    customer_email: params.customerEmail,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: params.amountCents,
          product_data: { name: "Emergency caregiver booking", description: params.description },
        },
      },
    ],
    payment_intent_data: {
      capture_method: "manual",
      transfer_data: { destination: params.caregiverStripeAccountId },
      metadata: { bookingId: String(params.bookingId) },
    },
    metadata: { bookingId: String(params.bookingId) },
    // Stripe requires at least 30 minutes.
    expires_at: Math.floor(Date.now() / 1000) + Math.max(30, params.expiresInMinutes) * 60,
    success_url: params.successUrl,
    cancel_url: params.cancelUrl,
  });
}

export async function getCheckoutSession(sessionId: string) {
  return stripe().checkout.sessions.retrieve(sessionId);
}

/** Charges the held card. No-op in dev mode. */
export async function captureHold(paymentIntentId: string | null) {
  if (!paymentIntentId) {
    if (paymentsEnabled()) throw new Error("Booking has no payment to capture");
    return;
  }
  await stripe().paymentIntents.capture(paymentIntentId, undefined, { idempotencyKey: `capture-${paymentIntentId}` });
}

/** Releases the hold on the card. No-op in dev mode; safe to call on an already-cancelled intent. */
export async function releaseHold(paymentIntentId: string | null) {
  if (!paymentIntentId || !paymentsEnabled()) return;
  try {
    await stripe().paymentIntents.cancel(paymentIntentId);
  } catch (err) {
    if (err instanceof Stripe.errors.StripeInvalidRequestError && err.code === "payment_intent_unexpected_state") return;
    throw err;
  }
}

export async function expireCheckout(sessionId: string | null) {
  if (!sessionId || !paymentsEnabled()) return;
  try {
    await stripe().checkout.sessions.expire(sessionId);
  } catch {
    // Already completed or expired.
  }
}
