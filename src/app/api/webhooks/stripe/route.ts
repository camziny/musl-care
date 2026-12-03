import type Stripe from "stripe";
import { and, eq } from "drizzle-orm";
import { db, careGivers, emergencyBookings } from "@/server/db/schema";
import { stripe, accountPayoutsEnabled } from "@/server/emergency/payments";
import { markPaymentHeld } from "@/server/emergency/bookings";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return new Response("Stripe webhook not configured", { status: 500 });

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(await req.text(), req.headers.get("stripe-signature") ?? "", secret);
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object;
      const bookingId = Number(session.metadata?.bookingId);
      if (bookingId && typeof session.payment_intent === "string") {
        await markPaymentHeld(bookingId, session.payment_intent);
      }
      break;
    }
    case "checkout.session.expired": {
      const bookingId = Number(event.data.object.metadata?.bookingId);
      if (bookingId) {
        await db
          .update(emergencyBookings)
          .set({ status: "cancelled", closedAt: new Date(), updatedAt: new Date() })
          .where(and(eq(emergencyBookings.id, bookingId), eq(emergencyBookings.status, "pending_payment")));
      }
      break;
    }
    case "account.updated": {
      const account = event.data.object;
      await db
        .update(careGivers)
        .set({ payoutsEnabled: accountPayoutsEnabled(account) })
        .where(eq(careGivers.stripeAccountId, account.id));
      break;
    }
    case "charge.refunded":
    case "charge.dispute.created": {
      // Not automated yet: surface in logs for manual follow-up.
      console.warn(`[stripe] ${event.type}`, event.data.object.id);
      break;
    }
  }

  return new Response("ok");
}
