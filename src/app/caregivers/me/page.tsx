import { ROUTES, signInUrl } from "@/lib/routes";
import { redirect } from "next/navigation";
import { getSession } from "@/server/session";
import { getCaregiverByAuthUserId } from "@/server/db/queries";

export const dynamic = "force-dynamic";

// Sends a signed-in user to their caregiver profile, or to registration if they don't have one yet.
export default async function MyCaregiverProfile() {
  const userId = (await getSession())?.user.id;
  if (!userId) redirect(signInUrl(ROUTES.myCaregiverProfile));

  const caregiver = await getCaregiverByAuthUserId(userId, false).catch(() => null);
  redirect(caregiver ? `/caregiver/${caregiver.id}/profile` : ROUTES.caregiverRegister);
}
