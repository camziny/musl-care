"use server";

import { auth, currentUser } from "@clerk/nextjs/server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db, careGivers, caregiverVetting } from "@/server/db/schema";
import { EMERGENCY, isValidTimeZone } from "@/lib/emergency/config";
import { ROUTES, signInUrl } from "@/lib/routes";
import { requireRole } from "./userChecks";
import {
  BookingError,
  acceptBooking,
  cancelBooking,
  createBooking,
  declineBooking,
  familyRespondToCompletion,
  signBookingConduct,
} from "@/server/emergency/bookings";
import { getOrCreateVetting, getVettingProgress, recomputeEmergencyApproval, recordSignature } from "@/server/emergency/vetting";
import { createConnectOnboardingLink, paymentsEnabled } from "@/server/emergency/payments";
import { appUrl } from "@/server/emergency/env";

const withError = (path: string, message: string) =>
  `${path}${path.includes("?") ? "&" : "?"}error=${encodeURIComponent(message)}`;

async function requireDbUser(returnTo: string) {
  const { userId: clerkUserId } = auth();
  if (!clerkUserId) redirect(signInUrl(returnTo));
  const user = await db.query.users.findFirst({ where: (m, { eq }) => eq(m.clerkUserId, clerkUserId) });
  if (!user) throw new Error("User not found");
  return user;
}

async function requireCaregiver() {
  const user = await requireDbUser(ROUTES.emergencyCaregiverDashboard);
  const caregiver = await db.query.careGivers.findFirst({ where: (m, { eq }) => eq(m.userId, user.id) });
  if (!caregiver) redirect(ROUTES.caregiverRegister);
  return { user, caregiver };
}

function requestMeta() {
  const h = headers();
  return {
    ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    userAgent: h.get("user-agent"),
  };
}

/** Runs a booking mutation, turning expected failures into a redirect with an error message. */
async function runOrRedirect(path: string, fn: () => Promise<unknown>) {
  try {
    await fn();
  } catch (err) {
    if (err instanceof BookingError) redirect(withError(path, err.message));
    throw err;
  }
  revalidatePath(path);
  redirect(path);
}

// ---------------------------------------------------------------------------
// Caregiver vetting
// ---------------------------------------------------------------------------

const DASHBOARD = "/caregivers/me/emergency";

export async function startBackgroundCheck() {
  const { caregiver } = await requireCaregiver();
  await getOrCreateVetting(caregiver.id);
  // TODO: create a Checkr invitation here once the vendor account exists. For now an admin
  // reviews and marks the result on /admin/caregivers.
  await db
    .update(caregiverVetting)
    .set({ backgroundCheckStatus: "pending", backgroundCheckSubmittedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(caregiverVetting.caregiverId, caregiver.id), eq(caregiverVetting.backgroundCheckStatus, "not_started")));
  revalidatePath(DASHBOARD);
  redirect(DASHBOARD);
}

const QUESTIONNAIRE_FIELDS = [
  "motivation",
  "yearsExperience",
  "responseTime",
  "emergencyHours",
  "agesComfortable",
  "hasTransportation",
  "cprFirstAid",
  "medicalEmergencyResponse",
  "reference1",
  "reference2",
] as const;

export async function submitQuestionnaire(formData: FormData) {
  const { caregiver } = await requireCaregiver();
  const answers: Record<string, string | string[]> = {};
  for (const key of QUESTIONNAIRE_FIELDS) {
    const values = formData.getAll(key).map((v) => String(v).trim()).filter(Boolean);
    answers[key] = values.length > 1 ? values : values[0] ?? "";
  }
  const required = ["motivation", "yearsExperience", "responseTime", "medicalEmergencyResponse", "reference1", "reference2"];
  if (required.some((k) => !answers[k])) {
    redirect(withError(`${DASHBOARD}/questionnaire`, "Please answer all required questions."));
  }
  await getOrCreateVetting(caregiver.id);
  await db
    .update(caregiverVetting)
    .set({ questionnaire: answers, questionnaireSubmittedAt: new Date(), updatedAt: new Date() })
    .where(eq(caregiverVetting.caregiverId, caregiver.id));
  await recomputeEmergencyApproval(caregiver.id);
  revalidatePath(DASHBOARD);
  redirect(DASHBOARD);
}

export async function markInterviewScheduled(formData: FormData) {
  const { caregiver } = await requireCaregiver();
  const when = new Date(String(formData.get("scheduledFor") || ""));
  if (Number.isNaN(when.getTime())) redirect(withError(DASHBOARD, "Enter the date and time of your interview."));
  await getOrCreateVetting(caregiver.id);
  await db
    .update(caregiverVetting)
    .set({ interviewStatus: "scheduled", interviewScheduledFor: when, updatedAt: new Date() })
    .where(and(eq(caregiverVetting.caregiverId, caregiver.id), eq(caregiverVetting.interviewStatus, "not_scheduled")));
  revalidatePath(DASHBOARD);
  redirect(DASHBOARD);
}

export async function signCaregiverAgreements(formData: FormData) {
  const { user, caregiver } = await requireCaregiver();
  const path = `${DASHBOARD}/agreements`;
  const signedName = String(formData.get("signedName") || "").trim();
  if (!signedName || formData.get("agreeLegal") !== "on" || formData.get("agreeConduct") !== "on") {
    redirect(withError(path, "Check both boxes and type your full name to sign."));
  }
  const progress = await getVettingProgress(caregiver);
  const step = progress.steps.find((s) => s.key === "agreements");
  if (!step?.available) redirect(withError(DASHBOARD, "Finish the earlier steps before signing."));

  const meta = requestMeta();
  await recordSignature({ userId: user.id, docType: "caregiver_legal", signedName, ...meta });
  await recordSignature({ userId: user.id, docType: "caregiver_conduct", signedName, ...meta });
  await recomputeEmergencyApproval(caregiver.id);
  revalidatePath(DASHBOARD);
  redirect(DASHBOARD);
}

export async function setEmergencyAvailability(available: boolean) {
  const { caregiver } = await requireCaregiver();
  if (available && !caregiver.emergencyApprovedAt) redirect(withError(DASHBOARD, "Finish vetting before turning this on."));
  if (available && paymentsEnabled() && !caregiver.payoutsEnabled) {
    redirect(withError(DASHBOARD, "Set up payouts before turning this on."));
  }
  const until =
    available && caregiver.caregiverMode === "standard" ? new Date(Date.now() + EMERGENCY.availableNowHours * 3_600_000) : null;
  await db
    .update(careGivers)
    .set({ emergencyAvailable: available, emergencyAvailableUntil: until, updatedAt: new Date() })
    .where(eq(careGivers.id, caregiver.id));
  revalidatePath(DASHBOARD);
  revalidatePath("/emergency");
  redirect(DASHBOARD);
}

export async function startPayoutOnboarding() {
  const { caregiver } = await requireCaregiver();
  if (!paymentsEnabled()) redirect(withError(DASHBOARD, "Payments aren't configured in this environment."));
  const clerk = await currentUser();
  const { accountId, url } = await createConnectOnboardingLink({
    existingAccountId: caregiver.stripeAccountId,
    email: clerk?.emailAddresses[0]?.emailAddress,
    returnUrl: `${appUrl()}${DASHBOARD}?payouts=return`,
    refreshUrl: `${appUrl()}${DASHBOARD}?payouts=refresh`,
  });
  if (!caregiver.stripeAccountId) {
    await db.update(careGivers).set({ stripeAccountId: accountId }).where(eq(careGivers.id, caregiver.id));
  }
  redirect(url);
}

// ---------------------------------------------------------------------------
// Bookings
// ---------------------------------------------------------------------------

export type BookingFormState = { error?: string };

export async function createBookingAction(_: BookingFormState, formData: FormData): Promise<BookingFormState> {
  const caregiverId = Number(formData.get("caregiverId"));
  const user = await requireDbUser(`/emergency/book/${caregiverId}`);
  const clerk = await currentUser();

  const careRequestId = Number(formData.get("careRequestId")) || null;
  if (careRequestId) {
    const own = await db.query.jobListings.findFirst({
      where: (m, { and, eq }) => and(eq(m.id, careRequestId), eq(m.creatorUserId, clerk!.id)),
    });
    if (!own) return { error: "Choose one of your care requests." };
  } else {
    return { error: "Complete the family questionnaire before booking." };
  }

  const timezone = String(formData.get("tz") || "");
  const address = String(formData.get("address") || "").trim();
  if (!address) return { error: "Enter the address where care is needed." };

  let redirectUrl: string;
  try {
    ({ redirectUrl } = await createBooking({
      familyUserId: user.id,
      familyEmail: clerk?.emailAddresses[0]?.emailAddress,
      careRequestId,
      caregiverId,
      start: new Date(String(formData.get("start"))),
      end: new Date(String(formData.get("end"))),
      timezone: isValidTimeZone(timezone) ? timezone : "America/New_York",
      address,
      notes: String(formData.get("notes") || "").trim() || null,
      familyPhone: String(formData.get("phone") || ""),
    }));
  } catch (err) {
    if (err instanceof BookingError) return { error: err.message };
    if (err instanceof Error && err.message.includes("not configured")) return { error: err.message };
    throw err;
  }
  redirect(redirectUrl);
}

const bookingPath = (id: number) => `/emergency/bookings/${id}`;

export async function acceptBookingAction(bookingId: number) {
  const user = await requireDbUser(bookingPath(bookingId));
  await runOrRedirect(bookingPath(bookingId), () => acceptBooking(bookingId, user.id));
}

export async function declineBookingAction(bookingId: number) {
  const user = await requireDbUser(bookingPath(bookingId));
  await runOrRedirect(bookingPath(bookingId), () => declineBooking(bookingId, user.id));
}

export async function cancelBookingAction(bookingId: number) {
  const user = await requireDbUser(bookingPath(bookingId));
  await runOrRedirect(bookingPath(bookingId), () => cancelBooking(bookingId, user.id));
}

export async function signBookingConductAction(bookingId: number, formData: FormData) {
  const user = await requireDbUser(bookingPath(bookingId));
  const signedName = String(formData.get("signedName") || "").trim();
  if (!signedName || formData.get("agree") !== "on") {
    redirect(withError(bookingPath(bookingId), "Check the box and type your full name to sign."));
  }
  await runOrRedirect(bookingPath(bookingId), () => signBookingConduct({ bookingId, userId: user.id, signedName, ...requestMeta() }));
}

export async function respondCompletionAction(bookingId: number, done: boolean) {
  const user = await requireDbUser(bookingPath(bookingId));
  await runOrRedirect(bookingPath(bookingId), () => familyRespondToCompletion(bookingId, user.id, done));
}

// ---------------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------------

const ADMIN_PATH = "/admin/caregivers";

async function requireAdmin() {
  const gate = await requireRole(["admin"]);
  if (!gate.ok) throw new Error("Forbidden");
}

export async function adminSetBackgroundCheck(caregiverId: number, status: "passed" | "failed") {
  await requireAdmin();
  await getOrCreateVetting(caregiverId);
  await db
    .update(caregiverVetting)
    .set({ backgroundCheckStatus: status, updatedAt: new Date() })
    .where(eq(caregiverVetting.caregiverId, caregiverId));
  await recomputeEmergencyApproval(caregiverId);
  revalidatePath(ADMIN_PATH);
}

export async function adminSetInterview(caregiverId: number, status: "passed" | "failed") {
  await requireAdmin();
  await getOrCreateVetting(caregiverId);
  await db.update(caregiverVetting).set({ interviewStatus: status, updatedAt: new Date() }).where(eq(caregiverVetting.caregiverId, caregiverId));
  await recomputeEmergencyApproval(caregiverId);
  revalidatePath(ADMIN_PATH);
}

export async function adminSaveNotes(caregiverId: number, formData: FormData) {
  await requireAdmin();
  await getOrCreateVetting(caregiverId);
  await db
    .update(caregiverVetting)
    .set({ reviewerNotes: String(formData.get("notes") || "").trim() || null, updatedAt: new Date() })
    .where(eq(caregiverVetting.caregiverId, caregiverId));
  revalidatePath(ADMIN_PATH);
}
