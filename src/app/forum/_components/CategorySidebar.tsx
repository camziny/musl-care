import Link from "next/link";
import { cn } from "@/lib/utils";

export function CategorySidebar({
  categories,
  activeSlug,
}: {
  categories: Array<{ id: number; name: string; slug: string }>;
  activeSlug?: string;
}) {
  const items = [{ id: 0, name: "All posts", href: "/forum", active: !activeSlug }].concat(
    categories.map((c) => ({ id: c.id, name: c.name, href: `/forum/c/${c.slug}`, active: activeSlug === c.slug }))
  );
  return (
    <nav aria-label="Forum categories" className="-mx-1 flex gap-1 overflow-x-auto pb-1 md:mx-0 md:flex-col md:overflow-visible">
      <p className="mb-2 hidden px-3 text-xs font-medium uppercase tracking-wide text-muted-foreground md:block">Categories</p>
      {items.map((c) => (
        <Link
          key={c.id}
          href={c.href}
          className={cn(
            "shrink-0 rounded-md px-3 py-2 text-sm transition-colors",
            c.active ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
          )}
        >
          {c.name}
        </Link>
      ))}
    </nav>
  );
}
