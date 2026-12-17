import { signInUrl } from "@/lib/routes";
import { listForumCategories, createForumPost } from "@/server/db/queries";
import { getSession } from "@/server/session";
import { redirect } from "next/navigation";
import { Input } from "@/components/ui/Input";
import { NativeSelect, Textarea } from "@/components/ui/Field";
import { PendingButton } from "@/components/ui/PendingButton";
import { PageContainer, PageHeader } from "@/components/layout/PageHeader";

export default async function NewPostPage() {
  // createForumPost throws for signed-out users, so send them to sign in first.
  const userId = (await getSession())?.user.id;
  if (!userId) redirect(signInUrl("/forum/new"));

  const categories = await listForumCategories();

  async function submit(formData: FormData) {
    "use server";
    const categoryId = Number(formData.get("categoryId"));
    const title = String(formData.get("title") || "");
    const content = String(formData.get("content") || "");
    const tagsRaw = String(formData.get("tags") || "");
    const tags = tagsRaw.split(",").map(t => t.trim()).filter(Boolean);
    const post = await createForumPost({ categoryId, title, content, tags });
    redirect(`/forum/p/${post.id}`);
  }

  return (
    <PageContainer className="max-w-2xl">
      <PageHeader title="Create Post" />
      <form action={submit} className="space-y-4">
        <NativeSelect name="categoryId" defaultValue="" aria-label="Category">
          <option value="" disabled>Select category</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </NativeSelect>
        <Input name="title" placeholder="Title" aria-label="Title" />
        <Textarea name="content" className="min-h-[192px]" placeholder="Share your question or experience" aria-label="Post" />
        <Input name="tags" placeholder="Tags (comma separated)" aria-label="Tags" />
        <div className="flex justify-end">
          <PendingButton pendingText="Posting…">Post</PendingButton>
        </div>
      </form>
    </PageContainer>
  );
}
