import { redirect } from "next/navigation";
import { getSession } from "@/server/session";
import { PageContainer, PageHeader } from "@/components/layout/PageHeader";
import { PendingButton } from "@/components/ui/PendingButton";
import { Label, fieldClass } from "@/components/ui/Field";
import { ErrorBanner } from "@/components/emergency/EmergencyBadges";
import { getCaregiverByAuthUserId } from "@/server/db/queries";
import { getVettingProgress } from "@/server/emergency/vetting";
import { signCaregiverAgreements } from "@/app/actions/emergency";
import { AGREEMENTS } from "@/lib/emergency/agreements";
import { ROUTES, signInUrl } from "@/lib/routes";

export const dynamic = "force-dynamic";

export default async function CaregiverAgreementsPage({ searchParams }: { searchParams: { error?: string } }) {
  const userId = (await getSession())?.user.id;
  if (!userId) redirect(signInUrl(`${ROUTES.emergencyCaregiverDashboard}/agreements`));
  const caregiver = await getCaregiverByAuthUserId(userId, false).catch(() => null);
  if (!caregiver) redirect(ROUTES.caregiverRegister);
  const { steps } = await getVettingProgress(caregiver);
  if (!steps.find((s) => s.key === "agreements")?.available) redirect(ROUTES.emergencyCaregiverDashboard);

  const docs = [AGREEMENTS.caregiver_legal, AGREEMENTS.caregiver_conduct];

  return (
    <PageContainer className="max-w-2xl">
      <PageHeader title="Agreements" description="Please read and sign both documents." />
      <ErrorBanner message={searchParams.error} />
      <form action={signCaregiverAgreements} className="space-y-6">
        {docs.map((doc, i) => (
          <section key={doc.title} className="rounded-lg border p-5">
            <h2 className="font-medium">{doc.title}</h2>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
              {doc.body.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <label className="mt-4 flex items-start gap-2 text-sm">
              <input type="checkbox" name={i === 0 ? "agreeLegal" : "agreeConduct"} className="mt-0.5 h-4 w-4" required />
              I have read and agree to the {doc.title}.
            </label>
          </section>
        ))}
        <div>
          <Label htmlFor="signedName" required>Type your full legal name to sign</Label>
          <input id="signedName" name="signedName" autoComplete="name" className={fieldClass} required />
        </div>
        <PendingButton pendingText="Signing…" className="w-full">Sign agreements</PendingButton>
      </form>
    </PageContainer>
  );
}
