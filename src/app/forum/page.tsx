import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Forum",
  description: "Placeholder description for forum page",
};
import { listForumCategories, ensureDefaultForumCategories } from "@/server/db/queries";
import { Suspense } from "react";
import { ForumShell } from "./_components/ForumShell";
import { ForumPostsList } from "./_components/ForumPostsList";
import { ForumPostsSkeleton } from "./_components/ForumPostsSkeleton";

export const dynamic = "force-dynamic";

export default async function ForumPage({ searchParams }: { searchParams: { q?: string; sort?: string } }) {
  await ensureDefaultForumCategories();
  const categories = await listForumCategories();
  return (
    <ForumShell title="Community Forum" categories={categories}>
      <Suspense fallback={<ForumPostsSkeleton />}>
        <ForumPostsList search={searchParams.q || undefined} sort={(searchParams.sort as any) || "recent"} />
      </Suspense>
    </ForumShell>
  );
}
