import { PostCardSkeleton } from "./PostCardSkeleton";

export function ForumPostsSkeleton() {
  return (
    <div className="divide-y rounded-lg border">
      {Array.from({ length: 5 }).map((_, i) => (
        <PostCardSkeleton key={i} />
      ))}
    </div>
  );
}

