import "server-only";
import { and, asc, desc, eq, gt, ilike, inArray, isNotNull, isNull, lte, ne, or, sql } from "drizzle-orm";
import { db, careGivers, emergencyBookings, users } from "@/server/db/schema";
import { EMERGENCY, formatCents, formatTimeRange, toE164 } from "@/lib/emergency/config";
import { appUrl } from "./env";
import { sendSms } from "./sms";
import {
  assertPaymentsUsable,
  captureHold,
  createHoldCheckout,
  expireCheckout,
  getCheckoutSession,
  paymentsEnabled,
  releaseHold,
} from "./payments";
import { recordSignature } from "./vetting";

export type Booking = typeof emergencyBookings.$inferSelect;
type Caregiver = typeof careGivers.$inferSelect;
export type BookingRole = "family" | "caregiver";

export class BookingError extends Error {}

const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;
const bookingUrl = (id: number) => `${appUrl()}/emergency/bookings/${id}`;

// ---------------------------------------------------------------------------
// Search
// ---------------------------------------------------------------------------

/** SQL conditions for "currently bookable for emergencies" (ignores time-slot conflicts). */
function bookableConditions(now: Date) {
  return [
    isNotNull(careGivers.emergencyApprovedAt),
    eq(careGivers.emergencyAvailable, true),
    or(isNull(careGivers.emergencyAvailableUntil), gt(careGivers.emergencyAvailableUntil, now)),
    ...(paymentsEnabled() ? [eq(careGivers.payoutsEnabled, true)] : []),
  ];
}

function noConflictCondition(start: Date, end: Date, excludeBookingId?: number) {
  return sql`not exists (
    select 1 from ${emergencyBookings} b
    where b.caregiver_id = "careGivers"."id"
      and b.status in ('pending_payment', 'requested', 'accepted')
      and b.start_at < ${end.toISOString()}::timestamptz
      and b.end_at > ${start.toISOString()}::timestamptz
      ${excludeBookingId ? sql`and b.id <> ${excludeBookingId}` : sql``}
  )`;
}

export type EmergencySearchFilters = {
  start: Date;
  end: Date;
  language?: string;
  religion?: string;
  careType?: string;
  city?: string;
  excludeUserId?: number;
};

export async function searchEmergencyCaregivers(filters: EmergencySearchFilters) {
  const conds = [...bookableConditions(new Date()), noConflictCondition(filters.start, filters.end)];
  if (filters.language) conds.push(sql`${filters.language} = any(${careGivers.languages})`);
  if (filters.religion) conds.push(sql`${careGivers.religion}::text = ${filters.religion}`);
  if (filters.careType) conds.push(or(sql`${careGivers.careType}::text = ${filters.careType}`, eq(careGivers.careType, "Both"))!);
  if (filters.city) conds.push(ilike(careGivers.city, `%${filters.city}%`));
  if (filters.excludeUserId) conds.push(ne(careGivers.userId, filters.excludeUserId));

  return db
    .select()
    .from(careGivers)
    .where(and(...conds))
    // Emergency-only caregivers first, then most recently approved.
    .orderBy(desc(sql`${careGivers.caregiverMode} = 'emergency_only'`), desc(careGivers.emergencyApprovedAt))
    .limit(60);
}

/** Distinct languages spoken by approved emergency caregivers, for the filter dropdown. */
export async function listEmergencyLanguages(): Promise<string[]> {
  const rows = await db
    .selectDistinct({ language: sql<string>`unnest(${careGivers.languages})` })
    .from(careGivers)
    .where(isNotNull(careGivers.emergencyApprovedAt));
  return rows.map((r) => r.language).filter(Boolean).sort();
}

export async function getBookableCaregiver(caregiverId: number, start: Date, end: Date) {
  const [row] = await db
    .select()
    .from(careGivers)
    .where(and(eq(careGivers.id, caregiverId), ...bookableConditions(new Date()), noConflictCondition(start, end)))
    .limit(1);
  return row ?? null;
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

/** Returns an error message, or null if the time frame is bookable. */
export function validateTimeframe(start: Date, end: Date, now = new Date()): string | null {
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return "Choose a start and end time.";
  // Small grace so "now" picked in the browser isn't rejected by the time the form submits.
  if (start.getTime() < now.getTime() - 15 * 60_000) return "Start time is in the past.";
  if (start.getTime() > now.getTime() + EMERGENCY.maxLeadHours * 3_600_000)
    return `Emergency bookings must start within ${EMERGENCY.maxLeadHours} hours.`;
  const minutes = (end.getTime() - start.getTime()) / 60_000;
  if (minutes < EMERGENCY.minDurationMinutes) return `Bookings must be at least ${EMERGENCY.minDurationMinutes} minutes.`;
  if (minutes > EMERGENCY.maxDurationHours * 60) return `Bookings can be at most ${EMERGENCY.maxDurationHours} hours.`;
  return null;
}

// ---------------------------------------------------------------------------
// Create + payment hold
// ---------------------------------------------------------------------------

export async function createBooking(input: {
  familyUserId: number;
  familyEmail?: string;
  careRequestId: number | null;
  caregiverId: number;
  start: Date;
  end: Date;
  timezone: string;
  address: string;
  notes: string | null;
  familyPhone: string;
}): Promise<{ bookingId: number; redirectUrl: string }> {
  assertPaymentsUsable();
  const timeframeError = validateTimeframe(input.start, input.end);
  if (timeframeError) throw new BookingError(timeframeError);
  const phone = toE164(input.familyPhone);
  if (!phone) throw new BookingError("Enter a valid US mobile number so we can text you.");

  // A family can only have one outstanding request at a time. Abandoned checkouts are cleared.
  const outstanding = await db.query.emergencyBookings.findMany({
    where: (m, { and, eq, inArray }) => and(eq(m.familyUserId, input.familyUserId), inArray(m.status, ["pending_payment", "requested"])),
  });
  for (const b of outstanding) {
    if (b.status === "requested") throw new BookingError("You already have a request waiting for a caregiver to respond.");
    await cancelPendingPayment(b);
  }

  const caregiver = await getBookableCaregiver(input.caregiverId, input.start, input.end);
  if (!caregiver) throw new BookingError("This caregiver is no longer available for that time. Try another caregiver.");
  if (caregiver.userId === input.familyUserId) throw new BookingError("You can't book yourself.");

  const [booking] = await db
    .insert(emergencyBookings)
    .values({
      familyUserId: input.familyUserId,
      careRequestId: input.careRequestId,
      caregiverId: caregiver.id,
      caregiverUserId: caregiver.userId,
      status: "pending_payment",
      startAt: input.start,
      endAt: input.end,
      timezone: input.timezone,
      address: input.address,
      notes: input.notes,
      familyPhone: phone,
      feeCents: EMERGENCY.feeCents,
      caregiverPayoutCents: EMERGENCY.caregiverPayoutCents,
    })
    .returning();

  if (!paymentsEnabled()) {
    // Dev mode: skip Checkout and go straight to the caregiver request.
    await markPaymentHeld(booking.id, null);
    return { bookingId: booking.id, redirectUrl: `/emergency/bookings/${booking.id}` };
  }

  const session = await createHoldCheckout({
    bookingId: booking.id,
    amountCents: booking.feeCents,
    caregiverStripeAccountId: caregiver.stripeAccountId!,
    description: `${firstName(caregiver.name)} · ${formatTimeRange(booking.startAt, booking.endAt, booking.timezone)}`,
    customerEmail: input.familyEmail,
    successUrl: `${appUrl()}/emergency/bookings/${booking.id}?session_id={CHECKOUT_SESSION_ID}`,
    cancelUrl: `${appUrl()}/emergency/bookings/${booking.id}?checkout=cancelled`,
    expiresInMinutes: EMERGENCY.checkoutTimeoutMinutes,
  });
  await db.update(emergencyBookings).set({ stripeCheckoutSessionId: session.id }).where(eq(emergencyBookings.id, booking.id));
  return { bookingId: booking.id, redirectUrl: session.url! };
}

async function cancelPendingPayment(b: Booking) {
  const [row] = await db
    .update(emergencyBookings)
    .set({ status: "cancelled", closedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(emergencyBookings.id, b.id), eq(emergencyBookings.status, "pending_payment")))
    .returning();
  if (row) await expireCheckout(row.stripeCheckoutSessionId);
}

/**
 * Card hold succeeded: pending_payment → requested, and the caregiver is texted.
 * Called from the Stripe webhook and from the Checkout success redirect; safe to call twice.
 */
export async function markPaymentHeld(bookingId: number, paymentIntentId: string | null) {
  const [booking] = await db
    .update(emergencyBookings)
    .set({
      status: "requested",
      stripePaymentIntentId: paymentIntentId,
      requestExpiresAt: new Date(Date.now() + EMERGENCY.requestTimeoutMinutes * 60_000),
      updatedAt: new Date(),
    })
    .where(and(eq(emergencyBookings.id, bookingId), eq(emergencyBookings.status, "pending_payment")))
    .returning();

  if (!booking) {
    // Already moved on. If it was cancelled while the family was in Checkout, don't keep their money held.
    const current = await db.query.emergencyBookings.findFirst({ where: (m, { eq }) => eq(m.id, bookingId) });
    if (current && current.status === "cancelled" && paymentIntentId) {
      await releaseHold(paymentIntentId);
    }
    return;
  }

  const caregiver = await getCaregiverRow(booking.caregiverId);
  await sendSms(
    toE164(caregiver.phoneNumber),
    `Ayah: New emergency booking request! ${formatTimeRange(booking.startAt, booking.endAt, booking.timezone)}. ` +
      `You'll earn ${formatCents(booking.caregiverPayoutCents)}. Accept or decline within ${EMERGENCY.requestTimeoutMinutes} min: ${bookingUrl(booking.id)}`
  );
}

/** Reconciles a Checkout redirect in case the webhook hasn't arrived (or isn't configured locally). */
export async function syncCheckoutSession(bookingId: number, sessionId: string) {
  if (!paymentsEnabled()) return;
  const booking = await db.query.emergencyBookings.findFirst({ where: (m, { eq }) => eq(m.id, bookingId) });
  if (!booking || booking.stripeCheckoutSessionId !== sessionId || booking.status !== "pending_payment") return;
  const session = await getCheckoutSession(sessionId);
  if (session.status === "complete" && typeof session.payment_intent === "string") {
    await markPaymentHeld(bookingId, session.payment_intent);
  }
}

// ---------------------------------------------------------------------------
// Caregiver response
// ---------------------------------------------------------------------------

export async function acceptBooking(bookingId: number, caregiverUserId: number) {
  const [booking] = await db
    .update(emergencyBookings)
    .set({ status: "accepted", acceptedAt: new Date(), updatedAt: new Date() })
    .where(
      and(
        eq(emergencyBookings.id, bookingId),
        eq(emergencyBookings.caregiverUserId, caregiverUserId),
        eq(emergencyBookings.status, "requested"),
        gt(emergencyBookings.requestExpiresAt, new Date()),
        sql`not exists (
          select 1 from ${emergencyBookings} other
          where other.caregiver_id = "emergency_bookings"."caregiver_id"
            and other.id <> "emergency_bookings"."id"
            and other.status = 'accepted'
            and other.start_at < "emergency_bookings"."end_at"
            and other.end_at > "emergency_bookings"."start_at"
        )`
      )
    )
    .returning();
  if (!booking) throw new BookingError("This request can no longer be accepted. It may have expired or been cancelled.");

  const caregiver = await getCaregiverRow(booking.caregiverId);
  await sendSms(
    booking.familyPhone,
    `Ayah: ${firstName(caregiver.name)} accepted your emergency booking. Sign the code of conduct to get their contact info: ${bookingUrl(booking.id)}`
  );
  return booking;
}

export async function declineBooking(bookingId: number, caregiverUserId: number) {
  const [booking] = await db
    .update(emergencyBookings)
    .set({ status: "declined", closedAt: new Date(), updatedAt: new Date() })
    .where(
      and(
        eq(emergencyBookings.id, bookingId),
        eq(emergencyBookings.caregiverUserId, caregiverUserId),
        eq(emergencyBookings.status, "requested")
      )
    )
    .returning();
  if (!booking) throw new BookingError("This request is no longer open.");
  await releaseHold(booking.stripePaymentIntentId);
  await sendSms(
    booking.familyPhone,
    `Ayah: Sorry, that caregiver isn't available. Your card hold was released. Find another emergency caregiver: ${appUrl()}/emergency`
  );
}

/** Family cancels before a caregiver accepts. Cancelling after acceptance needs a policy (TBD). */
export async function cancelBooking(bookingId: number, familyUserId: number) {
  const [booking] = await db
    .update(emergencyBookings)
    .set({ status: "cancelled", closedAt: new Date(), updatedAt: new Date() })
    .where(
      and(
        eq(emergencyBookings.id, bookingId),
        eq(emergencyBookings.familyUserId, familyUserId),
        inArray(emergencyBookings.status, ["pending_payment", "requested"])
      )
    )
    .returning();
  if (!booking) throw new BookingError("This booking can't be cancelled online. Contact support.");
  await expireCheckout(booking.stripeCheckoutSessionId);
  await releaseHold(booking.stripePaymentIntentId);
}

// ---------------------------------------------------------------------------
// Code of conduct + contact sharing
// ---------------------------------------------------------------------------

export async function signBookingConduct(params: {
  bookingId: number;
  userId: number;
  signedName: string;
  ip?: string | null;
  userAgent?: string | null;
}) {
  const booking = await db.query.emergencyBookings.findFirst({ where: (m, { eq }) => eq(m.id, params.bookingId) });
  if (!booking || booking.status !== "accepted") throw new BookingError("This booking isn't awaiting signatures.");
  const role = roleFor(booking, params.userId);
  if (!role) throw new BookingError("Not your booking.");

  const column = role === "family" ? emergencyBookings.familySignedAt : emergencyBookings.caregiverSignedAt;
  const [updated] = await db
    .update(emergencyBookings)
    .set(role === "family" ? { familySignedAt: new Date(), updatedAt: new Date() } : { caregiverSignedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(emergencyBookings.id, booking.id), isNull(column)))
    .returning();
  if (!updated) return; // already signed

  await recordSignature({
    userId: params.userId,
    docType: role === "family" ? "family_conduct" : "caregiver_conduct",
    signedName: params.signedName,
    bookingId: booking.id,
    ip: params.ip,
    userAgent: params.userAgent,
  });

  if (updated.familySignedAt && updated.caregiverSignedAt) await shareContacts(updated.id);
}

async function shareContacts(bookingId: number) {
  const [booking] = await db
    .update(emergencyBookings)
    .set({ contactSharedAt: new Date() })
    .where(and(eq(emergencyBookings.id, bookingId), isNull(emergencyBookings.contactSharedAt)))
    .returning();
  if (!booking) return;
  const caregiver = await getCaregiverRow(booking.caregiverId);
  const family = await db.query.users.findFirst({ where: (m, { eq }) => eq(m.id, booking.familyUserId) });
  const familyName = family?.publicName ? firstName(family.publicName) : "The family";
  const when = formatTimeRange(booking.startAt, booking.endAt, booking.timezone);

  await sendSms(
    booking.familyPhone,
    `Ayah: You're all set with ${firstName(caregiver.name)} for ${when}. Text or call them at ${toE164(caregiver.phoneNumber) ?? caregiver.phoneNumber}.`
  );
  await sendSms(
    toE164(caregiver.phoneNumber),
    `Ayah: You're all set with ${familyName} for ${when} at ${booking.address}. Text or call them at ${booking.familyPhone}.`
  );
}

// ---------------------------------------------------------------------------
// Completion + payout
// ---------------------------------------------------------------------------

/** Family answers "is the job complete?" (via SMS reply or the booking page). */
export async function familyRespondToCompletion(bookingId: number, familyUserId: number | null, done: boolean) {
  const booking = await db.query.emergencyBookings.findFirst({ where: (m, { eq }) => eq(m.id, bookingId) });
  if (!booking || booking.status !== "accepted") throw new BookingError("This booking isn't in progress.");
  if (familyUserId !== null && booking.familyUserId !== familyUserId) throw new BookingError("Not your booking.");
  if (booking.startAt.getTime() > Date.now()) throw new BookingError("The job hasn't started yet.");

  if (done) {
    await completeBooking(booking.id, "family_confirmed");
    return "Thanks! Payment has been sent to your caregiver.";
  }
  await db.update(emergencyBookings).set({ familySaidNotDoneAt: new Date(), updatedAt: new Date() }).where(eq(emergencyBookings.id, booking.id));
  return `No problem, we'll check back in ${EMERGENCY.completionPromptMinutesBeforeEnd} minutes.`;
}

/**
 * accepted → completed, then captures the hold (paying the caregiver).
 * The status is claimed before capturing so concurrent callers can't double-charge.
 */
export async function completeBooking(bookingId: number, source: "family_confirmed" | "auto") {
  const [booking] = await db
    .update(emergencyBookings)
    .set({ status: "completed", completionSource: source, closedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(emergencyBookings.id, bookingId), eq(emergencyBookings.status, "accepted")))
    .returning();
  if (!booking) return;

  try {
    await captureHold(booking.stripePaymentIntentId);
  } catch (err) {
    console.error(`[emergency] capture failed for booking ${booking.id}`, err);
    await db.update(emergencyBookings).set({ status: "payment_failed", updatedAt: new Date() }).where(eq(emergencyBookings.id, booking.id));
    return;
  }

  const caregiver = await getCaregiverRow(booking.caregiverId);
  await sendSms(
    toE164(caregiver.phoneNumber),
    `Ayah: Job complete! ${formatCents(booking.caregiverPayoutCents)} is on its way to your payout account. Thank you!`
  );
  if (source === "auto") {
    await sendSms(booking.familyPhone, `Ayah: Your booking with ${firstName(caregiver.name)} has ended and payment was processed. Thank you for using Ayah.`);
  }
}

// ---------------------------------------------------------------------------
// Scheduled work
// ---------------------------------------------------------------------------

/**
 * Advances time-based transitions. Every step is idempotent, so this can run every minute
 * from a cron and also opportunistically when a booking page loads.
 */
export async function runEmergencySweep(opts: { bookingId?: number } = {}) {
  const now = new Date();
  const scope = opts.bookingId ? [eq(emergencyBookings.id, opts.bookingId)] : [];
  const results = { abandoned: 0, expired: 0, prompted: 0, completed: 0 };

  // 1. Abandoned Checkout sessions.
  const abandoned = await db.query.emergencyBookings.findMany({
    where: and(
      eq(emergencyBookings.status, "pending_payment"),
      lte(emergencyBookings.createdAt, new Date(now.getTime() - (EMERGENCY.checkoutTimeoutMinutes + 5) * 60_000)),
      ...scope
    ),
  });
  for (const b of abandoned) {
    await cancelPendingPayment(b);
    results.abandoned++;
  }

  // 2. Requests the caregiver didn't answer in time.
  const expired = await db
    .update(emergencyBookings)
    .set({ status: "expired", closedAt: now, updatedAt: now })
    .where(and(eq(emergencyBookings.status, "requested"), lte(emergencyBookings.requestExpiresAt, now), ...scope))
    .returning();
  for (const b of expired) {
    await releaseHold(b.stripePaymentIntentId);
    await sendSms(
      b.familyPhone,
      `Ayah: The caregiver didn't respond in time, so your card hold was released. Find another emergency caregiver: ${appUrl()}/emergency`
    );
    results.expired++;
  }

  // 3. "Is the job complete?" prompt, 10 minutes before the end.
  const promptAt = new Date(now.getTime() + EMERGENCY.completionPromptMinutesBeforeEnd * 60_000);
  const toPrompt = await db
    .update(emergencyBookings)
    .set({ completionPromptedAt: now, updatedAt: now })
    .where(
      and(
        eq(emergencyBookings.status, "accepted"),
        isNull(emergencyBookings.completionPromptedAt),
        lte(emergencyBookings.endAt, promptAt),
        gt(emergencyBookings.endAt, now),
        ...scope
      )
    )
    .returning();
  for (const b of toPrompt) {
    const caregiver = await getCaregiverRow(b.caregiverId);
    await sendSms(b.familyPhone, `Ayah: Is ${firstName(caregiver.name)}'s job complete? Reply YES or NO. (${bookingUrl(b.id)})`);
    results.prompted++;
  }

  // 4. End time reached: pay automatically.
  const due = await db.query.emergencyBookings.findMany({
    where: and(eq(emergencyBookings.status, "accepted"), lte(emergencyBookings.endAt, now), ...scope),
    orderBy: asc(emergencyBookings.endAt),
  });
  for (const b of due) {
    await completeBooking(b.id, "auto");
    results.completed++;
  }

  return results;
}

/** The booking a family is being asked about, matched by the phone number that texted us. */
export async function findBookingAwaitingFamilyReply(phone: string) {
  return db.query.emergencyBookings.findFirst({
    where: (m, { and, eq, isNotNull }) => and(eq(m.familyPhone, phone), eq(m.status, "accepted"), isNotNull(m.completionPromptedAt)),
    orderBy: (m, { asc }) => asc(m.endAt),
  });
}

// ---------------------------------------------------------------------------
// Reads
// ---------------------------------------------------------------------------

export function roleFor(booking: Booking, userId: number): BookingRole | null {
  if (booking.familyUserId === userId) return "family";
  if (booking.caregiverUserId === userId) return "caregiver";
  return null;
}

async function getCaregiverRow(caregiverId: number): Promise<Caregiver> {
  const caregiver = await db.query.careGivers.findFirst({ where: (m, { eq }) => eq(m.id, caregiverId) });
  if (!caregiver) throw new Error(`Caregiver ${caregiverId} not found`);
  return caregiver;
}

export async function getBookingDetail(bookingId: number) {
  const booking = await db.query.emergencyBookings.findFirst({ where: (m, { eq }) => eq(m.id, bookingId) });
  if (!booking) return null;
  const [caregiver, family, careRequest] = await Promise.all([
    getCaregiverRow(booking.caregiverId),
    db.query.users.findFirst({ where: (m, { eq }) => eq(m.id, booking.familyUserId) }),
    booking.careRequestId
      ? db.query.jobListings.findFirst({ where: (m, { eq }) => eq(m.id, booking.careRequestId!) })
      : Promise.resolve(undefined),
  ]);
  return { booking, caregiver, family, careRequest };
}

export async function listBookingsForUser(userId: number, role: BookingRole) {
  const rows = await db
    .select({ booking: emergencyBookings, caregiverName: careGivers.name, familyName: users.publicName })
    .from(emergencyBookings)
    .innerJoin(careGivers, eq(careGivers.id, emergencyBookings.caregiverId))
    .innerJoin(users, eq(users.id, emergencyBookings.familyUserId))
    .where(role === "family" ? eq(emergencyBookings.familyUserId, userId) : eq(emergencyBookings.caregiverUserId, userId))
    .orderBy(desc(emergencyBookings.startAt))
    .limit(50);
  return rows;
}

/** True if the two users share a booking the caregiver has accepted (used to gate direct messages). */
export async function haveAcceptedBooking(userA: number, userB: number) {
  const row = await db.query.emergencyBookings.findFirst({
    where: (m, { and, or, eq, inArray }) =>
      and(
        inArray(m.status, ["accepted", "completed", "payment_failed"]),
        or(and(eq(m.familyUserId, userA), eq(m.caregiverUserId, userB)), and(eq(m.familyUserId, userB), eq(m.caregiverUserId, userA)))
      ),
  });
  return Boolean(row);
}
