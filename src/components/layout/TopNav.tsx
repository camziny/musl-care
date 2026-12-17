import { getSession } from "@/server/session";
import { getCaregiverByAuthUserId } from "@/server/db/queries";
import { TopNav as TopNavClient } from "@/app/_components/TopNav";

/** Resolves whether the signed-in user has a caregiver profile so the nav links to the right place. */
export async function TopNav() {
  const user = (await getSession())?.user;
  const hasCaregiverProfile = user
    ? !!(await getCaregiverByAuthUserId(user.id, false).catch(() => null))
    : false;
  return (
    <TopNavClient
      user={user ? { name: user.name, email: user.email } : null}
      hasCaregiverProfile={hasCaregiverProfile}
    />
  );
}
