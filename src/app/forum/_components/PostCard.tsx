import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { Heart, MessageSquare } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";

type Author = { id: number; publicName: string | null; locationCity: string | null; locationState: string | null };

export function PostCard({
  id,
  title,
  excerpt,
  createdAt,
  likeCount,
  commentCount,
  categoryName,
  author,
  tags,
}: {
  id: number;
  title: string;
  excerpt: string;
  createdAt: string;
  likeCount: number;
  commentCount: number;
  categoryName?: string;
  author?: Author | null;
  tags?: string[];
}) {
  return (
    <Link href={`/forum/p/${id}`} className="group block p-5 transition-colors hover:bg-muted/50">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Avatar name={author?.publicName} size={20} />
        <span className="font-medium text-foreground">{author?.publicName ?? "Anonymous"}</span>
        <span>·</span>
        <span>{formatDistanceToNow(new Date(createdAt), { addSuffix: true })}</span>
        {categoryName && (
          <>
            <span>·</span>
            <span>{categoryName}</span>
          </>
        )}
      </div>
      <h2 className="mt-2 font-medium underline-offset-4 group-hover:underline">{title}</h2>
      <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{excerpt}</p>
      <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <Heart className="h-3.5 w-3.5" /> {likeCount}
        </span>
        <span className="inline-flex items-center gap-1">
          <MessageSquare className="h-3.5 w-3.5" /> {commentCount}
        </span>
        {tags && tags.length > 0 && (
          <span className="hidden gap-2 sm:flex">
            {tags.slice(0, 3).map((t) => (
              <span key={t}>#{t}</span>
            ))}
          </span>
        )}
      </div>
    </Link>
  );
}
