import React from "react";
import { getSession } from "@/server/session";
import { db, careGivers, userTypeEnum } from "@/server/db/schema";
import { redirect } from "next/navigation";
import { ROUTES, signInUrl } from "@/lib/routes";
import { getCaregiverByAuthUserId } from "@/server/db/queries";
import ClientRegisterForm from "./ClientRegisterForm";
import { PageContainer, PageHeader } from "@/components/layout/PageHeader";
import { CaregiverTypeChoice, parseCaregiverMode } from "./CaregiverTypeChoice";

export type FormState = { ok: boolean; message?: string; redirectTo?: string };

async function registerAction(_: FormState, formData: FormData): Promise<FormState> {
  "use server";
  const authUserId = (await getSession())?.user.id;
  if (!authUserId) return { ok: false, message: "Please sign in" };

  const name = (formData.get("name") as string)?.trim();
  const phoneNumber = (formData.get("phoneNumber") as string)?.trim();
  const description = (formData.get("description") as string)?.trim();
  if (!name || !phoneNumber || !description) return { ok: false, message: "Name, phone, and about you are required" };

  const hourlyRateMin = Number(formData.get("hourlyRateMin") || 0);
  const hourlyRateMax = Number(formData.get("hourlyRateMax") || 0);
  if (hourlyRateMin < 0 || hourlyRateMax < 0) return { ok: false, message: "Hourly rates must be non-negative" };
  if (hourlyRateMax && hourlyRateMin && hourlyRateMax < hourlyRateMin) return { ok: false, message: "Max rate must be ≥ min rate" };

  const imageUrl = (formData.get("imageUrl") as string) || "";
  const languages = ((formData.get("languages") as string) || "").split(",").filter(Boolean);
  const sect = (formData.get("sect") as string) || "";
  const ethnicBackground = ((formData.get("ethnicBackground") as string) || "").split(",").filter(Boolean);
  const address = (formData.get("address") as string) || "";
  const city = (formData.get("city") as string) || "";
  const state = (formData.get("state") as string) || "";
  const postalCode = (formData.get("postalCode") as string) || "";
  const country = (formData.get("country") as string) || "";
  const caregiverMode = parseCaregiverMode(formData.get("caregiverMode"));
  if (!caregiverMode) return { ok: false, message: "Choose whether you're an emergency/backup or standard caregiver" };
  const availabilityJson = (formData.get("availability") as string) || "[]";
  let availabilityParsed: any = [];
  try { availabilityParsed = JSON.parse(availabilityJson); } catch {}

  const user = await db.query.users.findFirst({ where: (m, { eq }) => eq(m.authUserId, authUserId) });
  if (!user) return { ok: false, message: "User not found" };

  const existing = await db.query.careGivers.findFirst({ where: (m, { eq }) => eq(m.userId, user.id) });
  if (existing) return { ok: false, message: "You already have a caregiver profile" };

  await db.insert(careGivers).values({
    name,
    description,
    image: JSON.stringify({ url: imageUrl, alt: "Profile picture" }),
    phoneNumber,
    address,
    city,
    state,
    postalCode,
    country,
    userType: userTypeEnum.enumValues[0],
    userId: user.id,
    subscribed: false,
    languages,
    sect,
    ethnicBackground,
    careType: null,
    religion: null,
    muslimSect: null,
    agesServed: [],
    careCapacity: null,
    termOfCare: null,
    hourlyRateMin: String(hourlyRateMin || 0),
    hourlyRateMax: String(hourlyRateMax || 0),
    yearsExperience: null,
    aboutMe: null,
    availability: JSON.stringify(availabilityParsed),
    availabilityType: null,
    canCook: false,
    hasTransportation: false,
    canShopErrands: false,
    canHelpWithPets: false,
    canClean: false,
    canOrganize: false,
    canTutor: false,
    canPack: false,
    canMealPrep: false,
    isVaccinated: false,
    isSmoker: false,
    firstAidTraining: false,
    cprTraining: false,
    specialNeedsCare: false,
    backgroundChecked: false,
    caregiverMode,
  });

  // Emergency-only caregivers go straight to vetting; standard caregivers can opt in later.
  return { ok: true, redirectTo: caregiverMode === "emergency_only" ? ROUTES.emergencyCaregiverDashboard : "/caregivers" };
}

export default async function CareGiverRegisterPage({ searchParams }: { searchParams: { type?: string } }) {
  const userId = (await getSession())?.user.id;
  if (!userId) redirect(signInUrl(ROUTES.caregiverRegister));
  // One profile per user: send existing caregivers to their profile instead.
  if (await getCaregiverByAuthUserId(userId, false).catch(() => null)) redirect(ROUTES.myCaregiverProfile);

  const caregiverMode = parseCaregiverMode(searchParams.type);
  if (!caregiverMode) {
    return (
      <PageContainer className="max-w-4xl">
        <PageHeader title="Caregiver Registration" description="What kind of caregiver are you?" />
        <CaregiverTypeChoice />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="max-w-4xl">
      <PageHeader
        title="Caregiver Registration"
        description={caregiverMode === "emergency_only" ? "Create your emergency/backup caregiver profile" : "Create your caregiver profile"}
      />
      <ClientRegisterForm registerAction={registerAction} caregiverMode={caregiverMode} />
    </PageContainer>
  );
}
