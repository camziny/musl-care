import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { PageContainer, PageHeader } from "@/components/layout/PageHeader";
import { CategorySidebar } from "./CategorySidebar";
import { ForumSearch } from "./ForumSearch";

export function ForumShell({
  title,
  description,
  categories,
  activeSlug,
  children,
}: {
  title: string;
  description?: string;
  categories: Array<{ id: number; name: string; slug: string }>;
  activeSlug?: string;
  children: React.ReactNode;
}) {
  return (
    <PageContainer>
      <PageHeader
        title={title}
        description={description}
        actions={
          <Button asChild>
            <Link href="/forum/new">New post</Link>
          </Button>
        }
      />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-4 md:gap-10">
        <div className="md:col-span-1">
          <CategorySidebar categories={categories} activeSlug={activeSlug} />
        </div>
        <div className="space-y-4 md:col-span-3">
          <ForumSearch />
          {children}
        </div>
      </div>
    </PageContainer>
  );
}
