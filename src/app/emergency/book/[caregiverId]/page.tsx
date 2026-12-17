import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/server/session";
import { ArrowLeft } from "lucide-react";
import { PageContainer, PageHeader, EmptyState } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { ProfilePhoto, parseImageUrl } from "@/components/ui/ProfilePhoto";
import { EmergencyStatement } from "@/components/emergency/EmergencyBadges";
import { db } from "@/server/db/schema";
import { getBookableCaregiver, validateTimeframe } from "@/server/emergency/bookings";
import { createBookingAction } from "@/app/actions/emergency";
import { EMERGENCY, formatCents, formatTimeRange, isValidTimeZone } from "@/lib/emergency/config";
import { ROUTES, signInUrl } from "@/lib/routes";
import { BookingForm } from "./BookingForm";

export const dynamic = "force-dynamic";

export default async function BookEmergencyCaregiverPage({
  params,
  searchParams,
}: {
  params: { caregiverId: string };
  searchParams: { start?: string; end?: string; tz?: string };
}) {
  const caregiverId = Number(params.caregiverId);
  if (!Number.isInteger(caregiverId)) notFound();

  const authUserId = (await getSession())?.user.id;
  const here = `/emergency/book/${caregiverId}?${new URLSearchParams(searchParams as Record<string, string>).toString()}`;
  if (!authUserId) redirect(signInUrl(here));

  const caregiver = await db.query.careGivers.findFirst({ where: (m, { eq }) => eq(m.id, caregiverId) });
  if (!caregiver) notFound();

  const start = new Date(searchParams.start ?? "");
  const end = new Date(searchParams.end ?? "");
  const tz = searchParams.tz && isValidTimeZone(searchParams.tz) ? searchParams.tz : "America/New_York";
  const timeframeOk = !validateTimeframe(start, end);
  const available = timeframeOk ? await getBookableCaregiver(caregiverId, start, end) : null;

  // Families must complete the care questionnaire before booking.
  const careRequests = await db.query.jobListings.findMany({
    where: (m, { eq }) => eq(m.creatorUserId, authUserId),
    orderBy: (m, { desc }) => desc(m.createdAt),
    columns: { id: true, title: true, address: true, city: true, state: true, phoneNumber: true },
  });

  const firstName = caregiver.name.split(" ")[0];

  return (
    <PageContainer className="max-w-2xl">
      <Link href={`${ROUTES.emergency}?${new URLSearchParams(searchParams as Record<string, string>).toString()}`} className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to emergency caregivers
      </Link>
      <PageHeader title={`Book ${firstName}`} description={timeframeOk ? formatTimeRange(start, end, tz) : undefined} />

      <div className="mb-8 flex items-start gap-4">
        <ProfilePhoto src={parseImageUrl(caregiver.image)} name={caregiver.name} className="h-16 w-16" sizes="64px" />
        <div className="min-w-0 space-y-2">
          <p className="font-medium">{caregiver.name}</p>
          <EmergencyStatement caregiver={caregiver} />
        </div>
      </div>

      {!timeframeOk || !available ? (
        <EmptyState
          title={`${firstName} isn't available for that time`}
          description="They may have just been booked or gone offline. Pick another time or caregiver."
          action={
            <Button asChild variant="outline">
              <Link href={ROUTES.emergency}>Find another caregiver</Link>
            </Button>
          }
        />
      ) : careRequests.length === 0 ? (
        <EmptyState
          title="Tell us about your family first"
          description="Before booking, complete the family questionnaire so caregivers know who they'll be caring for. It only takes a few minutes."
          action={
            <Button asChild>
              <Link href={ROUTES.findCare}>Complete the questionnaire</Link>
            </Button>
          }
        />
      ) : (
        <BookingForm
          action={createBookingAction}
          caregiverId={caregiver.id}
          caregiverFirstName={firstName}
          careRequests={careRequests}
          defaultStart={searchParams.start}
          defaultEnd={searchParams.end}
          feeLabel={formatCents(EMERGENCY.feeCents)}
        />
      )}
    </PageContainer>
  );
}
