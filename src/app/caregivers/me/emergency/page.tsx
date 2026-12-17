import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/server/session";
import { CheckCircle2, Circle, XCircle } from "lucide-react";
import { PageContainer, PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { PendingButton } from "@/components/ui/PendingButton";
import { Label } from "@/components/ui/Field";
import { LocalDateTimeInput } from "@/components/emergency/TimeframeFields";
import { EmergencyStatement, ErrorBanner, isAvailableNow } from "@/components/emergency/EmergencyBadges";
import { BookingStatusBadge } from "@/components/emergency/BookingStatusBadge";
import { getCaregiverByAuthUserId } from "@/server/db/queries";
import { getVettingProgress, type VettingStep } from "@/server/emergency/vetting";
import { listBookingsForUser } from "@/server/emergency/bookings";
import { paymentsEnabled, syncPayoutStatus } from "@/server/emergency/payments";
import { markInterviewScheduled, setEmergencyAvailability, startPayoutOnboarding } from "@/app/actions/emergency";
import { EMERGENCY, formatCents, formatTimeRange } from "@/lib/emergency/config";
import { ROUTES, signInUrl } from "@/lib/routes";

export const dynamic = "force-dynamic";

export default async function EmergencyCaregiverDashboard({ searchParams }: { searchParams: { error?: string; payouts?: string } }) {
  const userId = (await getSession())?.user.id;
  if (!userId) redirect(signInUrl(ROUTES.emergencyCaregiverDashboard));
  let caregiver = await getCaregiverByAuthUserId(userId, false).catch(() => null);
  if (!caregiver) redirect(ROUTES.caregiverRegister);

  if (searchParams.payouts === "return" && caregiver.stripeAccountId) {
    caregiver = { ...caregiver, payoutsEnabled: await syncPayoutStatus(caregiver) };
  }

  const [{ steps, eligible, rejected }, bookings] = await Promise.all([
    getVettingProgress(caregiver),
    listBookingsForUser(caregiver.userId, "caregiver"),
  ]);
  const payments = paymentsEnabled();
  const needsPayouts = payments && !caregiver.payoutsEnabled;
  const availableNow = isAvailableNow(caregiver);
  const isEmergencyOnly = caregiver.caregiverMode === "emergency_only";
  const openBookings = bookings.filter((b) => ["requested", "accepted"].includes(b.booking.status));

  return (
    <PageContainer className="max-w-3xl">
      <PageHeader
        title="Emergency/backup caregiving"
        description={
          isEmergencyOnly
            ? "You're registered as an emergency/backup caregiver."
            : `Get booked for last-minute jobs and earn ${formatCents(EMERGENCY.caregiverPayoutCents)} per booking.`
        }
        actions={
          <Button asChild variant="outline">
            <Link href={ROUTES.myCaregiverProfile}>Edit profile</Link>
          </Button>
        }
      />
      <ErrorBanner message={searchParams.error} />
      <EmergencyStatement caregiver={caregiver} className="mb-8" />

      {/* Incoming + upcoming jobs */}
      {openBookings.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-3 font-medium">Your jobs</h2>
          <ul className="divide-y rounded-lg border">
            {openBookings.map(({ booking, familyName }) => (
              <li key={booking.id}>
                <Link href={`/emergency/bookings/${booking.id}`} className="flex items-center justify-between gap-4 p-4 hover:bg-muted/40">
                  <div>
                    <p className="font-medium">{familyName || "Family"}</p>
                    <p className="text-sm text-muted-foreground">{formatTimeRange(booking.startAt, booking.endAt, booking.timezone)}</p>
                  </div>
                  <BookingStatusBadge status={booking.status} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Availability toggle */}
      {eligible && (
        <section className="mb-10 rounded-lg border p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-medium">{isEmergencyOnly ? "Accepting emergency bookings" : "Available now for emergency caregiving"}</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {availableNow
                  ? caregiver.emergencyAvailableUntil
                    ? `On until ${caregiver.emergencyAvailableUntil.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })} (turns off automatically after ${EMERGENCY.availableNowHours} hours).`
                    : "Families can see and book you in the emergency tab."
                  : "You're hidden from emergency search."}
              </p>
            </div>
            <form action={setEmergencyAvailability.bind(null, !availableNow)}>
              <PendingButton variant={availableNow ? "outline" : "default"} disabled={!availableNow && needsPayouts}>
                {availableNow ? (isEmergencyOnly ? "Pause bookings" : "Turn off") : "Turn on"}
              </PendingButton>
            </form>
          </div>
        </section>
      )}

      {/* Payouts */}
      <section className="mb-10 rounded-lg border p-5">
        <h2 className="font-medium">Payouts</h2>
        {!payments ? (
          <p className="mt-1 text-sm text-muted-foreground">Payments aren&apos;t configured in this environment, so payout setup is skipped.</p>
        ) : caregiver.payoutsEnabled ? (
          <p className="mt-1 text-sm text-muted-foreground">Your payout account is connected. Earnings are sent automatically when a job completes.</p>
        ) : (
          <div className="mt-1 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">Connect a bank account through Stripe so we can pay you. Required before you can be booked.</p>
            <form action={startPayoutOnboarding}>
              <PendingButton variant="outline" pendingText="Opening Stripe…">
                {caregiver.stripeAccountId ? "Finish payout setup" : "Set up payouts"}
              </PendingButton>
            </form>
          </div>
        )}
      </section>

      {/* Vetting */}
      <section>
        <h2 className="mb-1 font-medium">Vetting</h2>
        <p className="mb-4 text-sm text-muted-foreground">
          {rejected
            ? "Unfortunately you weren't approved for emergency caregiving. Contact us if you have questions."
            : eligible
              ? "You're fully vetted."
              : isEmergencyOnly
                ? "Complete these steps to start receiving emergency bookings."
                : "To be considered for backup care, complete a background check and sign our agreements."}
        </p>
        <ol className="divide-y rounded-lg border">
          {steps.map((step) => (
            <li key={step.key} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-3">
                <StepIcon step={step} />
                <div>
                  <p className="font-medium">{step.label}</p>
                  <p className="text-sm text-muted-foreground">{step.status}</p>
                </div>
              </div>
              {step.available && <StepAction step={step} />}
            </li>
          ))}
        </ol>
      </section>
    </PageContainer>
  );
}

function StepIcon({ step }: { step: VettingStep }) {
  if (step.done) return <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />;
  if (step.status === "Not approved") return <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />;
  return <Circle className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />;
}

function StepAction({ step }: { step: VettingStep }) {
  switch (step.key) {
    case "background":
      return (
        <Button asChild size="sm">
          <Link href="/background-check">Start background check</Link>
        </Button>
      );
    case "questionnaire":
      return (
        <Button asChild size="sm">
          <Link href={`${ROUTES.emergencyCaregiverDashboard}/questionnaire`}>Answer questionnaire</Link>
        </Button>
      );
    case "interview": {
      const bookingUrl = process.env.NEXT_PUBLIC_INTERVIEW_BOOKING_URL;
      return (
        <form action={markInterviewScheduled} className="w-full space-y-2 sm:w-64">
          {bookingUrl && (
            <Button asChild size="sm" variant="outline" className="w-full">
              <a href={bookingUrl} target="_blank" rel="noreferrer">Pick a Zoom interview time</a>
            </Button>
          )}
          <Label htmlFor="scheduledFor" className="text-xs">When is your interview?</Label>
          <LocalDateTimeInput id="scheduledFor" name="scheduledFor" required />
          <PendingButton size="sm" className="w-full">I&apos;ve scheduled it</PendingButton>
        </form>
      );
    }
    case "agreements":
      return (
        <Button asChild size="sm">
          <Link href={`${ROUTES.emergencyCaregiverDashboard}/agreements`}>Review &amp; sign</Link>
        </Button>
      );
  }
}
