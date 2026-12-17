import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/server/session";
import { PageContainer, PageHeader, EmptyState } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { BookingStatusBadge } from "@/components/emergency/BookingStatusBadge";
import { db } from "@/server/db/schema";
import { listBookingsForUser, type BookingRole } from "@/server/emergency/bookings";
import { formatTimeRange } from "@/lib/emergency/config";
import { ROUTES, signInUrl } from "@/lib/routes";

export const dynamic = "force-dynamic";

export default async function EmergencyBookingsPage() {
  const authUserId = (await getSession())?.user.id;
  if (!authUserId) redirect(signInUrl(ROUTES.emergencyBookings));
  const user = await db.query.users.findFirst({ where: (m, { eq }) => eq(m.authUserId, authUserId) });
  if (!user) redirect(ROUTES.emergency);

  const [asFamily, asCaregiver] = await Promise.all([listBookingsForUser(user.id, "family"), listBookingsForUser(user.id, "caregiver")]);

  return (
    <PageContainer className="max-w-3xl">
      <PageHeader
        title="Emergency bookings"
        actions={
          <Button asChild>
            <Link href={ROUTES.emergency}>Book emergency care</Link>
          </Button>
        }
      />
      {asFamily.length === 0 && asCaregiver.length === 0 && (
        <EmptyState title="No bookings yet" description="Emergency bookings you make or receive will show up here." />
      )}
      {asCaregiver.length > 0 && <BookingList title="Jobs for you" rows={asCaregiver} role="caregiver" />}
      {asFamily.length > 0 && <BookingList title="Care you booked" rows={asFamily} role="family" />}
    </PageContainer>
  );
}

function BookingList({
  title,
  rows,
  role,
}: {
  title: string;
  rows: Awaited<ReturnType<typeof listBookingsForUser>>;
  role: BookingRole;
}) {
  return (
    <section className="mb-10">
      <h2 className="mb-3 font-medium">{title}</h2>
      <ul className="divide-y rounded-lg border">
        {rows.map(({ booking, caregiverName, familyName }) => (
          <li key={booking.id}>
            <Link href={`/emergency/bookings/${booking.id}`} className="flex items-center justify-between gap-4 p-4 hover:bg-muted/40">
              <div className="min-w-0">
                <p className="truncate font-medium">{role === "family" ? caregiverName : familyName || "Family"}</p>
                <p className="text-sm text-muted-foreground">{formatTimeRange(booking.startAt, booking.endAt, booking.timezone)}</p>
              </div>
              <BookingStatusBadge status={booking.status} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
