import { ROUTES } from "@/lib/routes";
import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Caregivers",
  description: "Placeholder description for caregivers page",
};
import Link from "next/link";
import CareGiverList from "../_components/CareGiverList";
import { PageContainer, PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";

export const dynamic = "force-dynamic";

export default function CareGivers() {
  return (
    <PageContainer>
      <PageHeader
        title="Caregivers"
        description="Browse trusted caregivers near you."
        actions={
          <Button asChild variant="outline">
            <Link href={ROUTES.caregiverRegister}>Become a caregiver</Link>
          </Button>
        }
      />
      <CareGiverList />
    </PageContainer>
  );
}
