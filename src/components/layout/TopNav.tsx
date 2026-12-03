import { auth } from "@clerk/nextjs/server";
import { getCaregiverByClerkUserId } from "@/server/db/queries";
import { TopNav as TopNavClient } from "@/app/_components/TopNav";

/** Resolves whether the signed-in user has a caregiver profile so the nav links to the right place. */
export async function TopNav() {
  const { userId } = auth();
  const hasCaregiverProfile = userId
    ? !!(await getCaregiverByClerkUserId(userId, false).catch(() => null))
    : false;
  return <TopNavClient hasCaregiverProfile={hasCaregiverProfile} />;
}
