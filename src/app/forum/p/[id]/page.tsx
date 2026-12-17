import { signInUrl } from "@/lib/routes";
import { getForumPost, listForumComments, getUsersPublic, MessagingLockedError } from "@/server/db/queries";
import { redirect } from "next/navigation";
import { ErrorBanner } from "@/components/emergency/EmergencyBadges";
import { addForumComment, toggleLikeComment, sendDirectMessage, reportContent } from "@/app/actions/forum";
import { getSession } from "@/server/session";
import { revalidatePath } from "next/cache";
import { ClientCommentForm } from "@/app/forum/_components/ClientCommentForm";
import { Button } from "@/components/ui/Button";
import { LikeClientButton } from "@/app/forum/_components/LikeClientButton";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import { Avatar } from "@/components/ui/Avatar";
import { fieldClass } from "@/components/ui/Field";
import { PageContainer } from "@/components/layout/PageHeader";

async function CommentForm({ postId, parentCommentId }: { postId: number; parentCommentId?: number | null }) {
  async function submit(formData: FormData) {
    "use server";
    const content = String(formData.get("content") || "");
    await addForumComment({ postId, parentCommentId: parentCommentId ?? null, content });
    revalidatePath(`/forum/p/${postId}`);
  }
  return <ClientCommentForm action={submit} />;
}

export default async function PostPage({ params, searchParams }: { params: { id: string }; searchParams: { dm_error?: string } }) {
  const postId = Number(params.id);
  const post = await getForumPost(postId);
  const comments = await listForumComments(postId);
  const authorIds = Array.from(new Set([post.authorUserId, ...comments.map(c => c.authorUserId)]));
  const authors = await getUsersPublic(authorIds);
  const authorById = new Map(authors.map(a => [a.id, a]));
  const userId = (await getSession())?.user.id;
  async function like(formData: FormData) {
    "use server";
    const commentId = Number(formData.get("commentId"));
    await toggleLikeComment(commentId);
    revalidatePath(`/forum/p/${postId}`);
  }
  async function messageAuthor(formData: FormData) {
    "use server";
    const recipient = Number(formData.get("recipient"));
    const content = String(formData.get("content") || "");
    try {
      await sendDirectMessage(recipient, content);
    } catch (err) {
      if (err instanceof MessagingLockedError) redirect(`/forum/p/${postId}?dm_error=${encodeURIComponent(err.message)}`);
      throw err;
    }
  }
  async function reportPost(formData: FormData) {
    "use server";
    const reason = String(formData.get("reason") || "");
    await reportContent({ targetType: "post", postId, reason });
  }
  async function reportComment(formData: FormData) {
    "use server";
    const commentId = Number(formData.get("commentId"));
    const reason = String(formData.get("reason") || "");
    await reportContent({ targetType: "comment", commentId, reason });
    revalidatePath(`/forum/p/${postId}`);
  }

  const byParent: Record<string, typeof comments> = {};
  for (const c of comments) {
    const key = String(c.parentCommentId ?? 0);
    if (!byParent[key]) byParent[key] = [] as any;
    byParent[key].push(c);
  }
  function renderThread(parentId: number | null, depth: number): JSX.Element[] {
    const key = String(parentId ?? 0);
    const arr = byParent[key] || [];
    return arr.map(c => (
      <div key={c.id} className={depth > 0 ? "ml-4 border-l pl-4 sm:ml-6" : ""}>
        <div className="py-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Avatar name={authorById.get(c.authorUserId)?.publicName} size={20} />
            <span className="font-medium text-foreground">{authorById.get(c.authorUserId)?.publicName ?? "User"}</span>
            <span>·</span>
            <span>{formatDistanceToNow(new Date(c.createdAt), { addSuffix: true })}</span>
          </div>
          <div className="mt-2 whitespace-pre-wrap text-sm">{c.content}</div>
          <div className="mt-2 flex items-start gap-4 text-xs">
            <form action={like}>
              <input type="hidden" name="commentId" value={c.id} />
              <LikeClientButton count={c.likeCount as any} />
            </form>
            {userId && (
              <details className="group">
                <summary className="cursor-pointer list-none text-muted-foreground hover:text-foreground">Reply</summary>
                <div className="mt-2 w-[min(32rem,80vw)]">
                  <CommentForm postId={postId} parentCommentId={c.id} />
                </div>
              </details>
            )}
            <details>
              <summary className="cursor-pointer list-none text-muted-foreground hover:text-foreground">Report</summary>
              <form action={reportComment} className="mt-2 flex gap-2">
                <input type="hidden" name="commentId" value={c.id} />
                <input name="reason" className={fieldClass} placeholder="Reason" required />
                <Button size="sm" variant="outline">Submit</Button>
              </form>
            </details>
          </div>
        </div>
        {renderThread(c.id, depth + 1)}
      </div>
    ));
  }
  const author = authorById.get(post.authorUserId);
  return (
    <PageContainer className="max-w-3xl">
      <Link href="/forum" className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to forum
      </Link>
      <ErrorBanner message={searchParams.dm_error} />
      <article className="border-b pb-8">
        <div className="flex items-center gap-3">
          <Avatar name={author?.publicName} size={36} />
          <div className="text-sm">
            <div className="font-medium">{author?.publicName ?? "User"}</div>
            <div className="text-xs text-muted-foreground">{format(new Date(post.createdAt), "MMM d, yyyy 'at' h:mm a")}</div>
          </div>
        </div>
        <h1 className="mt-5 text-2xl font-semibold tracking-tight sm:text-3xl">{post.title}</h1>
        <div className="mt-4 whitespace-pre-wrap leading-relaxed">{post.content}</div>
        <div className="mt-6 flex flex-wrap items-start gap-4 text-sm">
          {userId && (
            <details>
              <summary className="cursor-pointer list-none text-muted-foreground hover:text-foreground">Message author</summary>
              <form action={messageAuthor} className="mt-3 w-[min(32rem,85vw)] space-y-2">
                <input type="hidden" name="recipient" value={post.authorUserId} />
                <textarea name="content" className={`${fieldClass} h-24`} placeholder="Write a private message" required />
                <Button size="sm">Send</Button>
              </form>
            </details>
          )}
          <details>
            <summary className="cursor-pointer list-none text-muted-foreground hover:text-foreground">Report post</summary>
            <form action={reportPost} className="mt-3 flex w-[min(32rem,85vw)] gap-2">
              <input name="reason" className={fieldClass} placeholder="Reason" required />
              <Button size="sm" variant="outline">Submit</Button>
            </form>
          </details>
        </div>
      </article>
      <section className="pt-8">
        <h2 className="mb-4 font-medium">
          {comments.length} {comments.length === 1 ? "comment" : "comments"}
        </h2>
        {userId ? (
          <CommentForm postId={postId} />
        ) : (
          <div className="rounded-lg border bg-muted/40 p-4 text-sm text-muted-foreground">
            <Link href={signInUrl(`/forum/p/${postId}`)} className="font-medium text-foreground underline underline-offset-4">Sign in</Link> to join the discussion.
          </div>
        )}
        <div className="mt-4 divide-y">{renderThread(null, 0)}</div>
      </section>
    </PageContainer>
  );
}
