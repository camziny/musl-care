import { redirect } from "next/navigation";
import { getSession } from "@/server/session";
import { PageContainer, PageHeader } from "@/components/layout/PageHeader";
import { PendingButton } from "@/components/ui/PendingButton";
import { FormSection, Label, NativeSelect, StickyActions, Textarea, fieldClass } from "@/components/ui/Field";
import { ErrorBanner } from "@/components/emergency/EmergencyBadges";
import { getCaregiverByAuthUserId } from "@/server/db/queries";
import { submitQuestionnaire } from "@/app/actions/emergency";
import { ROUTES, signInUrl } from "@/lib/routes";

export const dynamic = "force-dynamic";

const HOURS = ["Weekday daytime", "Weekday evenings", "Overnight", "Weekends"];
const AGES = ["Infants (0–1)", "Toddlers (1–3)", "Children (4–12)", "Teens", "Elderly adults"];

export default async function EmergencyQuestionnairePage({ searchParams }: { searchParams: { error?: string } }) {
  const userId = (await getSession())?.user.id;
  if (!userId) redirect(signInUrl(`${ROUTES.emergencyCaregiverDashboard}/questionnaire`));
  const caregiver = await getCaregiverByAuthUserId(userId, false).catch(() => null);
  if (!caregiver) redirect(ROUTES.caregiverRegister);

  return (
    <PageContainer className="max-w-4xl">
      <PageHeader title="Emergency caregiver questionnaire" description="Helps us understand your experience before your interview." />
      <ErrorBanner message={searchParams.error} />
      <form action={submitQuestionnaire}>
        <FormSection title="About you">
          <div>
            <Label htmlFor="motivation" required>Why do you want to provide emergency/backup care?</Label>
            <Textarea id="motivation" name="motivation" required />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="yearsExperience" required>Years of caregiving experience</Label>
              <input id="yearsExperience" name="yearsExperience" type="number" min="0" className={fieldClass} required />
            </div>
            <div>
              <Label htmlFor="responseTime" required>How quickly can you usually get to a job?</Label>
              <NativeSelect id="responseTime" name="responseTime" required defaultValue="">
                <option value="" disabled>Choose one</option>
                <option>Within 1 hour</option>
                <option>1–3 hours</option>
                <option>Same day</option>
              </NativeSelect>
            </div>
          </div>
        </FormSection>
        <FormSection title="Availability & experience">
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">When are you usually available for emergencies?</legend>
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              {HOURS.map((h) => (
                <label key={h} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="emergencyHours" value={h} className="h-4 w-4" /> {h}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">Who are you comfortable caring for?</legend>
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              {AGES.map((a) => (
                <label key={a} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="agesComfortable" value={a} className="h-4 w-4" /> {a}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="hasTransportation">Reliable transportation?</Label>
              <NativeSelect id="hasTransportation" name="hasTransportation" defaultValue="Yes">
                <option>Yes</option>
                <option>No</option>
              </NativeSelect>
            </div>
            <div>
              <Label htmlFor="cprFirstAid">CPR / first aid certified?</Label>
              <NativeSelect id="cprFirstAid" name="cprFirstAid" defaultValue="No">
                <option>Yes</option>
                <option>No</option>
              </NativeSelect>
            </div>
          </div>
          <div>
            <Label htmlFor="medicalEmergencyResponse" required>A child in your care has a medical emergency. What do you do?</Label>
            <Textarea id="medicalEmergencyResponse" name="medicalEmergencyResponse" required />
          </div>
        </FormSection>
        <FormSection title="References" description="Two people who can speak to your caregiving (not family members).">
          <div>
            <Label htmlFor="reference1" required>Reference 1: name, relationship, phone</Label>
            <input id="reference1" name="reference1" className={fieldClass} required />
          </div>
          <div>
            <Label htmlFor="reference2" required>Reference 2: name, relationship, phone</Label>
            <input id="reference2" name="reference2" className={fieldClass} required />
          </div>
        </FormSection>
        <StickyActions>
          <PendingButton pendingText="Submitting…">Submit questionnaire</PendingButton>
        </StickyActions>
      </form>
    </PageContainer>
  );
}
