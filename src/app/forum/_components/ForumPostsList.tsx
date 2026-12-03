import { listForumPosts, getUsersPublic } from "@/server/db/queries";
import { PostCard } from "./PostCard";
import { EmptyState } from "@/components/layout/PageHeader";

export async function ForumPostsList({
  categoryId,
  search,
  sort,
  tag,
  categoryName,
}: {
  categoryId?: number;
  search?: string;
  sort?: "recent" | "trending";
  tag?: string;
  categoryName?: string;
}) {
  const posts = await listForumPosts({ categoryId, search, sort, tag });
  const authorIds = Array.from(new Set(posts.map((p) => p.authorUserId)));
  const authors = await getUsersPublic(authorIds);
  const authorById = new Map(authors.map((a) => [a.id, a]));
  if (posts.length === 0) {
    return (
      <EmptyState
        title="No posts found"
        description={search ? "Try a different search term." : "Start the conversation by creating the first post."}
      />
    );
  }
  return (
    <div className="divide-y rounded-lg border">
      {posts.map((p) => (
        <PostCard
          key={p.id}
          id={p.id}
          title={p.title}
          excerpt={p.content}
          createdAt={p.createdAt.toString()}
          likeCount={p.likeCount}
          commentCount={p.commentCount}
          categoryName={categoryName}
          author={authorById.get(p.authorUserId) || null}
          tags={p.tags as any}
        />
      ))}
    </div>
  );
}

