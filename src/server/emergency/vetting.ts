import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import { db, careGivers, caregiverVetting, agreementSignatures } from "@/server/db/schema";
import { AGREEMENT_VERSION } from "@/lib/emergency/config";
import type { AgreementType } from "@/lib/emergency/agreements";

type Caregiver = typeof careGivers.$inferSelect;
export type Vetting = typeof caregiverVetting.$inferSelect;

export async function getOrCreateVetting(caregiverId: number): Promise<Vetting> {
  const existing = await db.query.caregiverVetting.findFirst({ where: (m, { eq }) => eq(m.caregiverId, caregiverId) });
  if (existing) return existing;
  await db.insert(caregiverVetting).values({ caregiverId }).onConflictDoNothing();
  const row = await db.query.caregiverVetting.findFirst({ where: (m, { eq }) => eq(m.caregiverId, caregiverId) });
  if (!row) throw new Error("Failed to create vetting record");
  return row;
}

/** Signed the current version of an account-level (non-booking) agreement. */
export async function hasSignedAgreement(userId: number, docType: AgreementType) {
  const row = await db.query.agreementSignatures.findFirst({
    where: (m, { and, eq, isNull }) =>
      and(eq(m.userId, userId), eq(m.docType, docType), eq(m.docVersion, AGREEMENT_VERSION), isNull(m.bookingId)),
  });
  return Boolean(row);
}

export type VettingStep = {
  key: "background" | "questionnaire" | "interview" | "agreements";
  label: string;
  done: boolean;
  /** Whether the caregiver can act on this step yet. */
  available: boolean;
  status: string;
};

/**
 * Emergency-only caregivers: background check → questionnaire → Zoom interview → agreements.
 * Standard caregivers opting into backup care: background check → agreements.
 */
export async function getVettingProgress(caregiver: Caregiver) {
  const vetting = await getOrCreateVetting(caregiver.id);
  const [legal, conduct] = await Promise.all([
    hasSignedAgreement(caregiver.userId, "caregiver_legal"),
    hasSignedAgreement(caregiver.userId, "caregiver_conduct"),
  ]);
  const fullVetting = caregiver.caregiverMode === "emergency_only";

  const bgDone = vetting.backgroundCheckStatus === "passed";
  const questionnaireDone = Boolean(vetting.questionnaireSubmittedAt);
  const interviewDone = vetting.interviewStatus === "passed";
  const agreementsDone = legal && conduct;
  const readyForAgreements = fullVetting ? bgDone && questionnaireDone && interviewDone : bgDone;

  const steps: VettingStep[] = [
    {
      key: "background",
      label: "Background check",
      done: bgDone,
      available: vetting.backgroundCheckStatus === "not_started",
      status: {
        not_started: "Not started",
        pending: "In review (usually 3–5 business days)",
        passed: "Passed",
        failed: "Not approved",
      }[vetting.backgroundCheckStatus],
    },
  ];
  if (fullVetting) {
    steps.push(
      {
        key: "questionnaire",
        label: "Questionnaire",
        done: questionnaireDone,
        available: !questionnaireDone,
        status: questionnaireDone ? "Submitted" : "Not started",
      },
      {
        key: "interview",
        label: "Zoom interview",
        done: interviewDone,
        available: vetting.interviewStatus === "not_scheduled",
        status: {
          not_scheduled: "Not scheduled",
          scheduled: vetting.interviewScheduledFor
            ? `Scheduled for ${vetting.interviewScheduledFor.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}`
            : "Scheduled",
          passed: "Passed",
          failed: "Not approved",
        }[vetting.interviewStatus],
      }
    );
  }
  steps.push({
    key: "agreements",
    label: "Code of conduct & legal agreement",
    done: agreementsDone,
    available: readyForAgreements && !agreementsDone,
    status: agreementsDone ? "Signed" : readyForAgreements ? "Ready to sign" : fullVetting ? "Available after you pass the interview" : "Available after your background check passes",
  });

  const rejected = vetting.backgroundCheckStatus === "failed" || (fullVetting && vetting.interviewStatus === "failed");
  return { vetting, steps, eligible: !rejected && readyForAgreements && agreementsDone, rejected };
}

/**
 * Syncs `emergencyApprovedAt` (and `backgroundChecked`) with the vetting state.
 * Call after any vetting or agreement change.
 */
export async function recomputeEmergencyApproval(caregiverId: number) {
  const caregiver = await db.query.careGivers.findFirst({ where: (m, { eq }) => eq(m.id, caregiverId) });
  if (!caregiver) return;
  const { eligible, vetting } = await getVettingProgress(caregiver);
  const backgroundChecked = vetting.backgroundCheckStatus === "passed";

  if (eligible && !caregiver.emergencyApprovedAt) {
    await db
      .update(careGivers)
      .set({
        backgroundChecked,
        emergencyApprovedAt: new Date(),
        // Emergency-only caregivers are listed as soon as they're approved; they can pause later.
        ...(caregiver.caregiverMode === "emergency_only" ? { emergencyAvailable: true, emergencyAvailableUntil: null } : {}),
        updatedAt: new Date(),
      })
      .where(and(eq(careGivers.id, caregiverId), isNull(careGivers.emergencyApprovedAt)));
  } else if (!eligible && caregiver.emergencyApprovedAt) {
    await db
      .update(careGivers)
      .set({ backgroundChecked, emergencyApprovedAt: null, emergencyAvailable: false, updatedAt: new Date() })
      .where(eq(careGivers.id, caregiverId));
  } else if (caregiver.backgroundChecked !== backgroundChecked) {
    await db.update(careGivers).set({ backgroundChecked, updatedAt: new Date() }).where(eq(careGivers.id, caregiverId));
  }
}

export async function recordSignature(params: {
  userId: number;
  docType: AgreementType;
  signedName: string;
  bookingId?: number;
  ip?: string | null;
  userAgent?: string | null;
}) {
  await db.insert(agreementSignatures).values({
    userId: params.userId,
    docType: params.docType,
    docVersion: AGREEMENT_VERSION,
    bookingId: params.bookingId ?? null,
    signedName: params.signedName,
    ip: params.ip ?? null,
    userAgent: params.userAgent ?? null,
  });
}
