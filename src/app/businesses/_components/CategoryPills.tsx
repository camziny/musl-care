"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

const categories = [
  "All",
  "Daycare",
  "Tutoring",
  "Senior recreation",
  "Products",
  "Clothing & Accessories",
  "Catering",
  "Food/restaurant",
  "Umrah/Hajj booking",
  "Legal services",
  "Therapists",
] as const;

export default function CategoryPills() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const active = params?.get("category") || "All";

  function setCategory(value: string) {
    const sp = new URLSearchParams(params?.toString());
    if (value === "All") sp.delete("category"); else sp.set("category", value);
    sp.set("page", "1");
    router.push(`${pathname}?${sp.toString()}`);
  }

  return (
    <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
      {categories.map((c) => (
        <button
          key={c}
          onClick={() => setCategory(c)}
          aria-pressed={active === c}
          className={`shrink-0 rounded-md border px-3 py-1.5 text-sm transition-colors ${
            active === c ? "border-foreground bg-foreground text-background" : "text-muted-foreground hover:border-foreground/30 hover:text-foreground"
          }`}
        >
          {c}
        </button>
      ))}
    </div>
  );
}


