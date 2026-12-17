import { ROUTES } from "@/lib/routes";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getSession } from "@/server/session";
import { Button } from "@/components/ui/Button";
import { getCaregiverByAuthUserId } from "@/server/db/queries";
import CareGiverList from "./CareGiverList";
import { FeatureTiles } from "./FeatureTiles";

export const dynamic = "force-dynamic";

const HomePage = async () => {
  const authUserId = (await getSession())?.user.id;
  let hasProfile = false;

  if (authUserId) {
    try {
      hasProfile = !!(await getCaregiverByAuthUserId(authUserId, false));
    } catch {
      // No caregiver profile yet
    }
  }

  return (
    <>
      <section className="border-b">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div className="max-w-2xl">
            <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Find trusted Muslim caregivers</h1>
            <p className="mt-5 text-lg text-muted-foreground">
              Matching families with vetted caregivers who understand your values, culture, and needs.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link href="/care-seeker">I&apos;m looking for care</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href={hasProfile ? ROUTES.myCaregiverProfile : ROUTES.caregiverRegister}>
                  {hasProfile ? "View my profile" : "I'm a caregiver"}
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <FeatureTiles />
        </div>
      </section>

      <section>
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="mb-6 flex items-end justify-between">
            <h2 className="text-xl font-semibold tracking-tight">Featured caregivers</h2>
            <Link href="/caregivers" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <CareGiverList limit={6} />
        </div>
      </section>
    </>
  );
};

export default HomePage;
