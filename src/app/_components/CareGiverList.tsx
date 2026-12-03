import { ROUTES } from "@/lib/routes";
import Link from "next/link";
import { MapPin } from "lucide-react";
import { getCaregivers } from "@/server/db/queries";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ProfilePhoto, parseImageUrl } from "@/components/ui/ProfilePhoto";
import { EmptyState } from "@/components/layout/PageHeader";

function formatRate(min?: string | null, max?: string | null) {
  const lo = Number(min || 0);
  const hi = Number(max || 0);
  if (!lo && !hi) return null;
  if (lo && hi && lo !== hi) return `$${lo}–${hi}/hr`;
  return `$${lo || hi}/hr`;
}

export default async function CareGiverList({ limit }: { limit?: number }) {
  const careGivers = await getCaregivers(limit);

  if (careGivers.length === 0) {
    return (
      <EmptyState
        title="No caregivers yet"
        description="Caregiver profiles will show up here once they're created."
        action={
          <Button asChild variant="outline">
            <Link href={ROUTES.caregiverRegister}>Become a caregiver</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {careGivers.map((careGiver) => {
        const rate = formatRate(careGiver.hourlyRateMin, careGiver.hourlyRateMax);
        const location = [careGiver.city, careGiver.state].filter(Boolean).join(", ");
        const languages = careGiver.languages ?? [];
        return (
          <Link
            key={careGiver.id}
            href={`/caregivers/${careGiver.id}`}
            className="group flex flex-col rounded-lg border bg-card p-5 transition-colors hover:border-foreground/20"
          >
            <div className="flex items-start gap-4">
              <ProfilePhoto src={parseImageUrl(careGiver.image)} name={careGiver.name} className="h-14 w-14" sizes="56px" />
              <div className="min-w-0 flex-1">
                <h2 className="truncate font-medium underline-offset-4 group-hover:underline">{careGiver.name}</h2>
                {location && (
                  <p className="mt-0.5 flex items-center gap-1 truncate text-sm text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    {location}
                  </p>
                )}
              </div>
              {rate && <span className="shrink-0 text-sm font-medium">{rate}</span>}
            </div>
            <p className="mt-4 line-clamp-2 text-sm text-muted-foreground">{careGiver.description}</p>
            {(careGiver.careType || careGiver.yearsExperience || languages.length > 0) && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {careGiver.careType && <Badge>{careGiver.careType}</Badge>}
                {careGiver.yearsExperience ? <Badge>{careGiver.yearsExperience} yrs experience</Badge> : null}
                {languages.slice(0, 2).map((l) => (
                  <Badge key={l}>{l}</Badge>
                ))}
              </div>
            )}
          </Link>
        );
      })}
    </div>
  );
}
