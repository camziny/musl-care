import Image from "next/image";
import { cn } from "@/lib/utils";
import { getInitials } from "@/components/ui/Avatar";

/** Image fields are stored as JSON `{ url, alt }` strings, or occasionally a bare URL. */
export function parseImageUrl(raw: unknown): string {
  if (!raw || typeof raw !== "string") return "";
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed?.url === "string" ? parsed.url : "";
  } catch {
    return raw.startsWith("http") || raw.startsWith("/") ? raw : "";
  }
}

export function ProfilePhoto({
  src,
  name,
  className,
  sizes = "96px",
}: {
  src?: string;
  name?: string | null;
  className?: string;
  sizes?: string;
}) {
  return (
    <div className={cn("relative shrink-0 overflow-hidden rounded-md bg-muted", className)}>
      {src ? (
        // User-supplied URLs can be on any host; unoptimized skips the remotePatterns check so one odd host can't crash the page.
        <Image src={src} alt={name ? `${name}'s photo` : "Profile photo"} fill sizes={sizes} className="object-cover" unoptimized />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-sm font-medium text-muted-foreground">
          {getInitials(name)}
        </div>
      )}
    </div>
  );
}
