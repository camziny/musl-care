import type { Metadata } from "next";
import Link from "next/link";
import { getSession } from "@/server/session";
import { MapPin } from "lucide-react";
import { PageContainer, PageHeader, EmptyState } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { Label, NativeSelect, fieldClass } from "@/components/ui/Field";
import { ProfilePhoto, parseImageUrl } from "@/components/ui/ProfilePhoto";
import { Badge } from "@/components/ui/Badge";
import { TimeframeFields } from "@/components/emergency/TimeframeFields";
import { AvailableNowBadge, ErrorBanner, VettedBadge } from "@/components/emergency/EmergencyBadges";
import { careTypeEnum, db, religionEnum } from "@/server/db/schema";
import { listEmergencyLanguages, searchEmergencyCaregivers, validateTimeframe } from "@/server/emergency/bookings";
import { EMERGENCY, formatCents, formatTimeRange, isValidTimeZone } from "@/lib/emergency/config";
import { ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Emergency/Backup Caregiving",
  description: "Book a vetted caregiver on short notice.",
};
export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;
const param = (sp: SearchParams, key: string) => (typeof sp[key] === "string" ? (sp[key] as string) : "");

export default async function EmergencyPage({ searchParams }: { searchParams: SearchParams }) {
  const authUserId = (await getSession())?.user.id;
  const dbUser = authUserId ? await db.query.users.findFirst({ where: (m, { eq }) => eq(m.authUserId, authUserId) }) : null;

  const startRaw = param(searchParams, "start");
  const endRaw = param(searchParams, "end");
  const tzRaw = param(searchParams, "tz");
  const tz = isValidTimeZone(tzRaw) ? tzRaw : "America/New_York";
  const filters = {
    language: param(searchParams, "language"),
    religion: param(searchParams, "religion"),
    careType: param(searchParams, "careType"),
    city: param(searchParams, "city").trim(),
  };

  const hasTimeframe = Boolean(startRaw && endRaw);
  const start = new Date(startRaw);
  const end = new Date(endRaw);
  const timeframeError = hasTimeframe ? validateTimeframe(start, end) : null;
  const [languages, results] = await Promise.all([
    listEmergencyLanguages(),
    hasTimeframe && !timeframeError
      ? searchEmergencyCaregivers({ start, end, ...filters, excludeUserId: dbUser?.id })
      : Promise.resolve(null),
  ]);

  const bookQuery = new URLSearchParams({ start: startRaw, end: endRaw, tz }).toString();

  return (
    <PageContainer>
      <PageHeader
        title="Emergency/Backup Caregiving"
        description={`Book a vetted caregiver on short notice. A flat ${formatCents(EMERGENCY.feeCents)} is held on your card and only charged once the job is done.`}
        actions={
          authUserId ? (
            <Button asChild variant="outline">
              <Link href={ROUTES.emergencyBookings}>My bookings</Link>
            </Button>
          ) : undefined
        }
      />

      <form method="get" className="mb-10 space-y-4 rounded-lg border bg-card p-5">
        <TimeframeFields defaultStart={startRaw || undefined} defaultEnd={endRaw || undefined} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Label htmlFor="language">Language</Label>
            <NativeSelect id="language" name="language" defaultValue={filters.language}>
              <option value="">Any language</option>
              {languages.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </NativeSelect>
          </div>
          <div>
            <Label htmlFor="religion">Religion</Label>
            <NativeSelect id="religion" name="religion" defaultValue={filters.religion}>
              <option value="">Any</option>
              {religionEnum.enumValues.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </NativeSelect>
          </div>
          <div>
            <Label htmlFor="careType">Care needed</Label>
            <NativeSelect id="careType" name="careType" defaultValue={filters.careType}>
              <option value="">Any</option>
              {careTypeEnum.enumValues.filter((c) => c !== "Both").map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </NativeSelect>
          </div>
          <div>
            <Label htmlFor="city">City</Label>
            <input id="city" name="city" defaultValue={filters.city} className={fieldClass} placeholder="Any city" />
          </div>
        </div>
        <div className="flex justify-end">
          <Button type="submit">Find available caregivers</Button>
        </div>
      </form>

      <ErrorBanner message={timeframeError ?? undefined} />

      {!results ? (
        !timeframeError && (
          <EmptyState title="When do you need care?" description="Choose a time frame above to see caregivers available for it." />
        )
      ) : results.length === 0 ? (
        <EmptyState
          title="No caregivers available for that time"
          description="Try a different time frame or fewer filters. New caregivers turn on availability throughout the day."
        />
      ) : (
        <>
          <p className="mb-4 text-sm text-muted-foreground">
            {results.length} available · {formatTimeRange(start, end, tz)}
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((c) => {
              const location = [c.city, c.state].filter(Boolean).join(", ");
              return (
                <div key={c.id} className="flex flex-col rounded-lg border bg-card p-5">
                  <div className="flex items-start gap-4">
                    <ProfilePhoto src={parseImageUrl(c.image)} name={c.name} className="h-14 w-14" sizes="56px" />
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate font-medium">{c.name}</h2>
                      {location && (
                        <p className="mt-0.5 flex items-center gap-1 truncate text-sm text-muted-foreground">
                          <MapPin className="h-3.5 w-3.5 shrink-0" />
                          {location}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {c.caregiverMode === "emergency_only" ? <VettedBadge /> : <AvailableNowBadge />}
                  </div>
                  <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{c.description}</p>
                  {(c.languages ?? []).length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {c.languages.slice(0, 3).map((l) => (
                        <Badge key={l}>{l}</Badge>
                      ))}
                      {c.religion && <Badge>{c.religion}</Badge>}
                    </div>
                  )}
                  <div className="mt-auto flex gap-2 pt-5">
                    <Button asChild variant="outline" className="flex-1">
                      <Link href={`/caregivers/${c.id}`}>Profile</Link>
                    </Button>
                    <Button asChild className="flex-1">
                      <Link href={`/emergency/book/${c.id}?${bookQuery}`}>Book now</Link>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </PageContainer>
  );
}
