export function PostCardSkeleton() {
  return (
    <div className="animate-pulse p-5">
      <div className="flex items-center gap-2">
        <div className="h-5 w-5 rounded-full bg-muted" />
        <div className="h-3 w-40 rounded bg-muted" />
      </div>
      <div className="mt-3 h-4 w-2/3 rounded bg-muted" />
      <div className="mt-2 h-3 w-full rounded bg-muted" />
      <div className="mt-1.5 h-3 w-5/6 rounded bg-muted" />
    </div>
  );
}
