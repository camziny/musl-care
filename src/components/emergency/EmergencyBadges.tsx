import { ShieldCheck, Siren } from "lucide-react";
import { cn } from "@/lib/utils";

type CaregiverLike = {
  caregiverMode: "standard" | "emergency_only";
  emergencyApprovedAt: Date | null;
  emergencyAvailable: boolean;
  emergencyAvailableUntil: Date | null;
};

export function isAvailableNow(c: CaregiverLike, now = new Date()) {
  return Boolean(
    c.emergencyApprovedAt && c.emergencyAvailable && (!c.emergencyAvailableUntil || c.emergencyAvailableUntil > now)
  );
}

/** The profile statement from the spec, plus the vetted check mark. */
export function EmergencyStatement({ caregiver, className }: { caregiver: CaregiverLike; className?: string }) {
  if (caregiver.caregiverMode === "emergency_only") {
    return (
      <div className={cn("flex flex-wrap items-center gap-2", className)}>
        <span className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-red-800">
          <Siren className="h-3.5 w-3.5" /> I am an emergency/backup caregiver only
        </span>
        {caregiver.emergencyApprovedAt && <VettedBadge />}
      </div>
    );
  }
  if (!caregiver.emergencyApprovedAt) return null;
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <span className="inline-flex items-center rounded-md border bg-muted px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-foreground/80">
        I am a regular caregiver, occasionally available for backup care
      </span>
      {isAvailableNow(caregiver) && <AvailableNowBadge />}
    </div>
  );
}

export function VettedBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-800">
      <ShieldCheck className="h-3.5 w-3.5" /> Background checked &amp; vetted
    </span>
  );
}

export function AvailableNowBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-800">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Available now for emergencies
    </span>
  );
}

export function ErrorBanner({ message }: { message?: string | string[] }) {
  if (!message || Array.isArray(message)) return null;
  return (
    <div role="alert" className="mb-6 rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
      {message}
    </div>
  );
}
