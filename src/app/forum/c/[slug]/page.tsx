import { listForumCategories } from "@/server/db/queries";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ForumShell } from "../../_components/ForumShell";
import { ForumPostsList } from "../../_components/ForumPostsList";
import { ForumPostsSkeleton } from "../../_components/ForumPostsSkeleton";

export default async function CategoryPage({ params, searchParams }: { params: { slug: string }; searchParams: { q?: string; sort?: string; tag?: string } }) {
  const categories = await listForumCategories();
  const category = categories.find((c) => c.slug === params.slug);
  if (!category) notFound();
  return (
    <ForumShell title={category.name} categories={categories} activeSlug={category.slug}>
      <Suspense fallback={<ForumPostsSkeleton />}>
        <ForumPostsList categoryId={category.id} categoryName={category.name} search={searchParams.q || undefined} sort={(searchParams.sort as any) || "recent"} tag={searchParams.tag || undefined} />
      </Suspense>
    </ForumShell>
  );
}
