import type { Metadata } from "next";
import Link from "next/link";
import { getSession } from "@/server/session";
import { Check } from "lucide-react";
import { PageContainer, PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { PendingButton } from "@/components/ui/PendingButton";
import { getCaregiverByAuthUserId } from "@/server/db/queries";
import { getOrCreateVetting } from "@/server/emergency/vetting";
import { startBackgroundCheck } from "@/app/actions/emergency";
import { ROUTES, signInUrl } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Background Check",
  description: "Complete your caregiver verification.",
};
export const dynamic = "force-dynamic";

const INCLUDED = ["Criminal record check", "Identity verification", "Address history verification", "Reference checks"];

export default async function BackgroundCheckPage() {
  const userId = (await getSession())?.user.id;
  const caregiver = userId ? await getCaregiverByAuthUserId(userId, false).catch(() => null) : null;
  const vetting = caregiver ? await getOrCreateVetting(caregiver.id) : null;

  return (
    <PageContainer className="max-w-2xl">
      <PageHeader title="Background check" description="Every Ayah caregiver is verified before families can book them." />
      <div className="space-y-6 rounded-lg border p-6">
        <div>
          <h2 className="font-medium">What&apos;s included</h2>
          <ul className="mt-3 space-y-2">
            {INCLUDED.map((item) => (
              <li key={item} className="flex items-center gap-2 text-sm text-muted-foreground">
                <Check className="h-4 w-4" /> {item}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-muted-foreground">This usually takes 3–5 business days.</p>
        </div>

        {!userId ? (
          <Button asChild className="w-full">
            <Link href={signInUrl("/background-check")}>Sign in to start</Link>
          </Button>
        ) : !caregiver ? (
          <Button asChild className="w-full">
            <Link href={ROUTES.caregiverRegister}>Create your caregiver profile first</Link>
          </Button>
        ) : vetting?.backgroundCheckStatus === "not_started" ? (
          <form action={startBackgroundCheck} className="space-y-3">
            <PendingButton className="w-full" size="lg" pendingText="Submitting…">Start background check</PendingButton>
            <p className="text-center text-xs text-muted-foreground">
              By proceeding, you consent to a background check and agree to our background check terms.
            </p>
          </form>
        ) : (
          <div className="flex flex-col items-center gap-3 text-center">
            <p className="text-sm">
              Status:{" "}
              <span className="font-medium">
                {{ pending: "In review", passed: "Passed", failed: "Not approved", not_started: "Not started" }[vetting!.backgroundCheckStatus]}
              </span>
            </p>
            <Button asChild variant="outline">
              <Link href={ROUTES.emergencyCaregiverDashboard}>Back to vetting</Link>
            </Button>
          </div>
        )}
      </div>
    </PageContainer>
  );
}
