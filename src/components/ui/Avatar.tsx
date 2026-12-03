type Props = { name?: string | null; size?: number };

export function getInitials(name?: string | null, fallback = "?") {
  return (
    (name || "")
      .split(" ")
      .filter(Boolean)
      .map((p) => p[0]?.toUpperCase())
      .slice(0, 2)
      .join("") || fallback
  );
}

export function Avatar({ name, size = 32 }: Props) {
  const dimension = `${size}px`;
  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-full bg-muted font-medium text-muted-foreground"
      style={{ width: dimension, height: dimension }}
    >
      <span className="text-xs">{getInitials(name, "U")}</span>
    </div>
  );
}
