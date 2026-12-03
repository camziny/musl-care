import Link from "next/link";
import { ArrowRight, Siren, HeartHandshake } from "lucide-react";
import { ROUTES } from "@/lib/routes";
import { EMERGENCY, formatCents } from "@/lib/emergency/config";

export type CaregiverMode = "standard" | "emergency_only";

export function parseCaregiverMode(value: unknown): CaregiverMode | null {
  return value === "standard" || value === "emergency_only" ? value : null;
}

const OPTIONS = [
  {
    mode: "emergency_only" as const,
    icon: Siren,
    title: "Emergency/backup caregiver only",
    body: `Get booked by families who need care on short notice. Earn ${formatCents(EMERGENCY.caregiverPayoutCents)} per booking. Requires a background check, questionnaire, and Zoom interview.`,
  },
  {
    mode: "standard" as const,
    icon: HeartHandshake,
    title: "Standard caregiver",
    body: "Families find you for ongoing care. You can also turn on availability for occasional emergency/backup jobs once your background check is done.",
  },
];

export function CaregiverTypeChoice() {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {OPTIONS.map(({ mode, icon: Icon, title, body }) => (
        <Link
          key={mode}
          href={`${ROUTES.caregiverRegister}?type=${mode}`}
          className="group flex flex-col rounded-lg border bg-card p-6 transition-colors hover:border-foreground/30"
        >
          <Icon className="h-6 w-6 text-muted-foreground" />
          <h2 className="mt-4 font-medium">{title}</h2>
          <p className="mt-2 flex-1 text-sm text-muted-foreground">{body}</p>
          <span className="mt-5 inline-flex items-center gap-1 text-sm font-medium">
            Continue <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
      ))}
    </div>
  );
}
