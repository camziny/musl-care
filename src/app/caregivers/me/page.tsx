import { ROUTES, signInUrl } from "@/lib/routes";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { getCaregiverByClerkUserId } from "@/server/db/queries";

export const dynamic = "force-dynamic";

// Sends a signed-in user to their caregiver profile, or to registration if they don't have one yet.
export default async function MyCaregiverProfile() {
  const { userId } = auth();
  if (!userId) redirect(signInUrl(ROUTES.myCaregiverProfile));

  const caregiver = await getCaregiverByClerkUserId(userId, false).catch(() => null);
  redirect(caregiver ? `/caregiver/${caregiver.id}/profile` : ROUTES.caregiverRegister);
}
