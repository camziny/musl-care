import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/server/session";
import { ArrowLeft, Phone } from "lucide-react";
import { PageContainer, PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { PendingButton } from "@/components/ui/PendingButton";
import { Label, fieldClass } from "@/components/ui/Field";
import { ErrorBanner } from "@/components/emergency/EmergencyBadges";
import { BookingStatusBadge } from "@/components/emergency/BookingStatusBadge";
import { db } from "@/server/db/schema";
import { getBookingDetail, roleFor, runEmergencySweep, syncCheckoutSession, type Booking, type BookingRole } from "@/server/emergency/bookings";
import {
  acceptBookingAction,
  cancelBookingAction,
  declineBookingAction,
  respondCompletionAction,
  signBookingConductAction,
} from "@/app/actions/emergency";
import { AGREEMENTS } from "@/lib/emergency/agreements";
import { formatCents, formatTimeRange, toE164 } from "@/lib/emergency/config";
import { ROUTES, signInUrl } from "@/lib/routes";

export const dynamic = "force-dynamic";

export default async function EmergencyBookingPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { session_id?: string; checkout?: string; error?: string };
}) {
  const bookingId = Number(params.id);
  if (!Number.isInteger(bookingId)) notFound();
  const authUserId = (await getSession())?.user.id;
  if (!authUserId) redirect(signInUrl(`/emergency/bookings/${bookingId}`));
  const user = await db.query.users.findFirst({ where: (m, { eq }) => eq(m.authUserId, authUserId) });
  if (!user) notFound();

  // Catch up on anything the webhook/cron hasn't processed yet. Only parties to the booking can trigger it.
  const pre = await db.query.emergencyBookings.findFirst({ where: (m, { eq }) => eq(m.id, bookingId) });
  if (!pre || !roleFor(pre, user.id)) notFound();
  if (searchParams.session_id) await syncCheckoutSession(bookingId, searchParams.session_id);
  await runEmergencySweep({ bookingId });

  const detail = await getBookingDetail(bookingId);
  if (!detail) notFound();
  const { booking, caregiver, family, careRequest } = detail;
  const role = roleFor(booking, user.id)!;
  const caregiverFirst = caregiver.name.split(" ")[0];
  const familyName = family?.publicName || "The family";
  const now = new Date();
  const accepted = ["accepted", "completed", "payment_failed"].includes(booking.status);
  const mySignature = role === "family" ? booking.familySignedAt : booking.caregiverSignedAt;

  return (
    <PageContainer className="max-w-2xl">
      <Link href={ROUTES.emergencyBookings} className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> All bookings
      </Link>
      <PageHeader
        title={role === "family" ? `Emergency care with ${caregiverFirst}` : `Emergency job for ${familyName}`}
        description={formatTimeRange(booking.startAt, booking.endAt, booking.timezone)}
        actions={<BookingStatusBadge status={booking.status} />}
      />
      <ErrorBanner message={searchParams.error} />
      {searchParams.checkout === "cancelled" && booking.status === "pending_payment" && (
        <ErrorBanner message="Payment wasn't completed, so the caregiver hasn't been notified yet." />
      )}

      <section className="space-y-6">
        <StatusPanel booking={booking} role={role} caregiverFirst={caregiverFirst} now={now} />

        {/* Caregiver: respond to the request */}
        {role === "caregiver" && booking.status === "requested" && (
          <div className="flex gap-3">
            <form action={acceptBookingAction.bind(null, booking.id)} className="flex-1">
              <PendingButton className="w-full" size="lg" pendingText="Accepting…">
                Accept · earn {formatCents(booking.caregiverPayoutCents)}
              </PendingButton>
            </form>
            <form action={declineBookingAction.bind(null, booking.id)}>
              <PendingButton variant="outline" size="lg" pendingText="Declining…">Decline</PendingButton>
            </form>
          </div>
        )}

        {/* Family: cancel before acceptance */}
        {role === "family" && (booking.status === "requested" || booking.status === "pending_payment") && (
          <form action={cancelBookingAction.bind(null, booking.id)}>
            <PendingButton variant="outline" pendingText="Cancelling…">Cancel request</PendingButton>
          </form>
        )}

        {/* Both: code of conduct after acceptance */}
        {booking.status === "accepted" && !mySignature && (
          <ConductForm bookingId={booking.id} role={role} />
        )}

        {/* Contact details once both have signed */}
        {accepted && (
          <div className="rounded-lg border p-5">
            <h2 className="font-medium">Contact</h2>
            {booking.contactSharedAt ? (
              <p className="mt-2 flex items-center gap-2 text-sm">
                <Phone className="h-4 w-4 text-muted-foreground" />
                {role === "family" ? (
                  <>
                    {caregiverFirst}: <a className="underline" href={`sms:${toE164(caregiver.phoneNumber) ?? caregiver.phoneNumber}`}>{toE164(caregiver.phoneNumber) ?? caregiver.phoneNumber}</a>
                  </>
                ) : (
                  <>
                    {familyName}: <a className="underline" href={`sms:${booking.familyPhone}`}>{booking.familyPhone}</a>
                  </>
                )}
              </p>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">
                Shared by text once you both sign the code of conduct.{" "}
                {mySignature ? `Waiting on ${role === "family" ? caregiverFirst : familyName}.` : ""}
              </p>
            )}
          </div>
        )}

        {/* Family: completion check */}
        {role === "family" && booking.status === "accepted" && booking.startAt <= now && (
          <div className="rounded-lg border p-5">
            <h2 className="font-medium">Is {caregiverFirst}&apos;s job complete?</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Saying yes sends payment to {caregiverFirst}. Otherwise payment is processed automatically at the booked end time.
            </p>
            <div className="mt-4 flex gap-3">
              <form action={respondCompletionAction.bind(null, booking.id, true)}>
                <PendingButton pendingText="Processing…">Yes, it&apos;s complete</PendingButton>
              </form>
              {booking.completionPromptedAt && (
                <form action={respondCompletionAction.bind(null, booking.id, false)}>
                  <PendingButton variant="outline" pendingText="Saving…">Not yet</PendingButton>
                </form>
              )}
            </div>
          </div>
        )}

        {/* Details */}
        <dl className="grid grid-cols-1 gap-4 rounded-lg border p-5 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">When</dt>
            <dd className="mt-0.5">{formatTimeRange(booking.startAt, booking.endAt, booking.timezone)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">{role === "family" ? "Flat fee" : "Your earnings"}</dt>
            <dd className="mt-0.5">{formatCents(role === "family" ? booking.feeCents : booking.caregiverPayoutCents)}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-muted-foreground">Where</dt>
            <dd className="mt-0.5">
              {role === "family" || accepted ? booking.address : [careRequest?.city, careRequest?.state].filter(Boolean).join(", ") || "Shared after you accept"}
            </dd>
          </div>
          {careRequest && (
            <div className="sm:col-span-2">
              <dt className="text-muted-foreground">Care needed</dt>
              <dd className="mt-0.5 whitespace-pre-line">
                {[careRequest.careType, careRequest.numberOfPeople ? `${careRequest.numberOfPeople} ${careRequest.numberOfPeople === 1 ? "person" : "people"}` : null, careRequest.agesOfPeople?.length ? `Ages: ${careRequest.agesOfPeople.join(", ")}` : null]
                  .filter(Boolean)
                  .join(" · ")}
              </dd>
            </div>
          )}
          {booking.notes && (role === "family" || accepted) && (
            <div className="sm:col-span-2">
              <dt className="text-muted-foreground">Notes</dt>
              <dd className="mt-0.5 whitespace-pre-line">{booking.notes}</dd>
            </div>
          )}
        </dl>

        {["declined", "expired", "cancelled"].includes(booking.status) && role === "family" && (
          <Button asChild>
            <Link href={ROUTES.emergency}>Find another caregiver</Link>
          </Button>
        )}
      </section>
    </PageContainer>
  );
}

function StatusPanel({ booking, role, caregiverFirst, now }: { booking: Booking; role: BookingRole; caregiverFirst: string; now: Date }) {
  const minutesLeft = booking.requestExpiresAt ? Math.max(0, Math.round((booking.requestExpiresAt.getTime() - now.getTime()) / 60_000)) : 0;
  const messages: Record<Booking["status"], Record<BookingRole, string>> = {
    pending_payment: {
      family: "Waiting for your payment details. The caregiver is notified once your card hold goes through.",
      caregiver: "The family is finishing payment.",
    },
    requested: {
      family: `We've notified ${caregiverFirst}. They have ${minutesLeft} min to respond. Your card is held, not charged.`,
      caregiver: `A family needs emergency care. You have ${minutesLeft} min to respond. You'll earn ${formatCents(booking.caregiverPayoutCents)}.`,
    },
    accepted: {
      family: `${caregiverFirst} accepted! Sign the code of conduct below to exchange contact info.`,
      caregiver: "You accepted this job. Sign the code of conduct below to exchange contact info.",
    },
    completed: {
      family: "Job complete. Payment was processed. Thank you for using Ayah.",
      caregiver: `Job complete. ${formatCents(booking.caregiverPayoutCents)} is on its way to your payout account.`,
    },
    declined: {
      family: `${caregiverFirst} wasn't able to take this booking. Your card hold was released.`,
      caregiver: "You declined this request.",
    },
    expired: {
      family: `${caregiverFirst} didn't respond in time. Your card hold was released.`,
      caregiver: "This request expired before it was accepted.",
    },
    cancelled: {
      family: "You cancelled this request. Any card hold was released.",
      caregiver: "The family cancelled this request.",
    },
    payment_failed: {
      family: "We couldn't process payment for this booking. Our team will reach out.",
      caregiver: "There was a problem processing payment. Our team is on it and will be in touch.",
    },
  };
  return <p className="rounded-lg border bg-muted/40 p-4 text-sm">{messages[booking.status][role]}</p>;
}

function ConductForm({ bookingId, role }: { bookingId: number; role: BookingRole }) {
  const doc = AGREEMENTS[role === "family" ? "family_conduct" : "caregiver_conduct"];
  return (
    <form action={signBookingConductAction.bind(null, bookingId)} className="space-y-4 rounded-lg border p-5">
      <h2 className="font-medium">{doc.title}</h2>
      <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
        {doc.body.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="agree" className="mt-0.5 h-4 w-4" required />
        I have read and agree to the {doc.title}.
      </label>
      <div>
        <Label htmlFor="signedName" required>Type your full name to sign</Label>
        <input id="signedName" name="signedName" className={fieldClass} autoComplete="name" required />
      </div>
      <PendingButton pendingText="Signing…">Sign</PendingButton>
    </form>
  );
}
