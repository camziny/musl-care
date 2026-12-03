import { desc, eq, isNotNull, or } from "drizzle-orm";
import { db, careGivers, caregiverVetting } from "@/server/db/schema";
import { requireRole } from "@/app/actions/userChecks";
import { adminSaveNotes, adminSetBackgroundCheck, adminSetInterview } from "@/app/actions/emergency";
import { hasSignedAgreement } from "@/server/emergency/vetting";
import { PageContainer, PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Field";

export const dynamic = "force-dynamic";

export default async function AdminCaregiverVettingPage() {
  const gate = await requireRole(["admin"]);
  if (!gate.ok) return <PageContainer>Forbidden</PageContainer>;

  // Anyone who has started vetting, plus emergency-only caregivers who haven't yet.
  const rows = await db
    .select({ caregiver: careGivers, vetting: caregiverVetting })
    .from(careGivers)
    .leftJoin(caregiverVetting, eq(caregiverVetting.caregiverId, careGivers.id))
    .where(or(isNotNull(caregiverVetting.id), eq(careGivers.caregiverMode, "emergency_only")))
    .orderBy(desc(careGivers.updatedAt));

  const signed = await Promise.all(
    rows.map(async ({ caregiver }) =>
      (await hasSignedAgreement(caregiver.userId, "caregiver_legal")) && (await hasSignedAgreement(caregiver.userId, "caregiver_conduct"))
    )
  );

  return (
    <PageContainer>
      <PageHeader title="Caregiver vetting" description="Record background check and interview results. Approval happens automatically once every step is done." />
      <div className="space-y-4">
        {rows.length === 0 && <p className="text-sm text-muted-foreground">No caregivers in vetting.</p>}
        {rows.map(({ caregiver, vetting }, i) => {
          const answers = (vetting?.questionnaire ?? null) as Record<string, string | string[]> | null;
          return (
            <div key={caregiver.id} className="rounded-lg border p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-medium">
                  {caregiver.name} <span className="text-sm font-normal text-muted-foreground">· {caregiver.phoneNumber} · {[caregiver.city, caregiver.state].filter(Boolean).join(", ")}</span>
                </h2>
                <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {caregiver.caregiverMode === "emergency_only" ? "Emergency only" : "Standard"} · {caregiver.emergencyApprovedAt ? "Approved" : "Not approved"}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 text-sm md:grid-cols-4">
                <Step label="Background check" value={vetting?.backgroundCheckStatus ?? "not_started"}>
                  <PassFail onPass={adminSetBackgroundCheck.bind(null, caregiver.id, "passed")} onFail={adminSetBackgroundCheck.bind(null, caregiver.id, "failed")} />
                </Step>
                <Step label="Questionnaire" value={vetting?.questionnaireSubmittedAt ? "submitted" : caregiver.caregiverMode === "standard" ? "n/a" : "not submitted"} />
                <Step
                  label="Interview"
                  value={
                    caregiver.caregiverMode === "standard"
                      ? "n/a"
                      : `${vetting?.interviewStatus ?? "not_scheduled"}${vetting?.interviewScheduledFor ? ` · ${vetting.interviewScheduledFor.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}` : ""}`
                  }
                >
                  {caregiver.caregiverMode === "emergency_only" && (
                    <PassFail onPass={adminSetInterview.bind(null, caregiver.id, "passed")} onFail={adminSetInterview.bind(null, caregiver.id, "failed")} />
                  )}
                </Step>
                <Step label="Agreements" value={signed[i] ? "signed" : "not signed"} />
              </div>

              {answers && (
                <details className="mt-4 text-sm">
                  <summary className="cursor-pointer text-muted-foreground">Questionnaire answers</summary>
                  <dl className="mt-2 grid gap-2">
                    {Object.entries(answers).map(([k, v]) => (
                      <div key={k}>
                        <dt className="font-medium">{k}</dt>
                        <dd className="whitespace-pre-line text-muted-foreground">{Array.isArray(v) ? v.join(", ") : v || "—"}</dd>
                      </div>
                    ))}
                  </dl>
                </details>
              )}

              <form action={adminSaveNotes.bind(null, caregiver.id)} className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
                <Textarea name="notes" defaultValue={vetting?.reviewerNotes ?? ""} placeholder="Reviewer notes (internal)" className="min-h-[60px]" />
                <Button type="submit" variant="outline" size="sm">Save notes</Button>
              </form>
            </div>
          );
        })}
      </div>
    </PageContainer>
  );
}

function Step({ label, value, children }: { label: string; value: string; children?: React.ReactNode }) {
  return (
    <div>
      <p className="text-muted-foreground">{label}</p>
      <p className="mt-0.5 font-medium">{value.replace(/_/g, " ")}</p>
      {children && <div className="mt-2">{children}</div>}
    </div>
  );
}

function PassFail({ onPass, onFail }: { onPass: () => Promise<void>; onFail: () => Promise<void> }) {
  return (
    <div className="flex gap-2">
      <form action={onPass}>
        <Button type="submit" size="sm">Pass</Button>
      </form>
      <form action={onFail}>
        <Button type="submit" size="sm" variant="outline">Fail</Button>
      </form>
    </div>
  );
}
