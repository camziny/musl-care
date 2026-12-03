import { cn } from "@/lib/utils";

type Status = "pending_payment" | "requested" | "accepted" | "completed" | "declined" | "expired" | "cancelled" | "payment_failed";

const LABELS: Record<Status, { label: string; className: string }> = {
  pending_payment: { label: "Awaiting payment", className: "bg-muted text-foreground/80" },
  requested: { label: "Waiting for caregiver", className: "border-amber-200 bg-amber-50 text-amber-800" },
  accepted: { label: "Confirmed", className: "border-emerald-200 bg-emerald-50 text-emerald-800" },
  completed: { label: "Completed", className: "bg-muted text-foreground/80" },
  declined: { label: "Declined", className: "bg-muted text-muted-foreground" },
  expired: { label: "Expired", className: "bg-muted text-muted-foreground" },
  cancelled: { label: "Cancelled", className: "bg-muted text-muted-foreground" },
  payment_failed: { label: "Payment issue", className: "border-red-200 bg-red-50 text-red-800" },
};

export function BookingStatusBadge({ status }: { status: Status }) {
  const { label, className } = LABELS[status];
  return <span className={cn("inline-flex items-center rounded-md border px-2 py-1 text-xs font-medium", className)}>{label}</span>;
}
