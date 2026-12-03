/**
 * Emergency/backup caregiving business rules.
 *
 * Several of these are placeholders chosen without client sign-off. They live here so a
 * follow-up can change them in one place. Open questions are marked TBD.
 */
export const EMERGENCY = {
  /** Flat fee charged to the family per booking. */
  feeCents: 200_00,
  /**
   * What the caregiver receives. The client wants 100% to go to the caregiver, so Ayah
   * absorbs Stripe fees (~$6/booking). TBD: pass fees to family or caregiver instead?
   */
  caregiverPayoutCents: 200_00,
  /** How long a caregiver has to accept before the request expires and the hold is released. TBD */
  requestTimeoutMinutes: 30,
  /** Latest a booking can start, measured from now. Keeps it "emergency" and inside Stripe's ~7-day hold window. TBD */
  maxLeadHours: 48,
  minDurationMinutes: 60,
  /** Longest job the flat fee covers. TBD */
  maxDurationHours: 12,
  /** Family gets the "is the job complete?" text this long before the end time. */
  completionPromptMinutesBeforeEnd: 10,
  /** A standard caregiver's "available now" toggle switches itself off after this long. */
  availableNowHours: 12,
  /** Abandoned Stripe Checkout sessions are cancelled after this long. */
  checkoutTimeoutMinutes: 30,
} as const;

export const AGREEMENT_VERSION = "2026-12-draft";

export function formatCents(cents: number) {
  return `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}

/** Normalizes a US-style phone number to E.164 (+1XXXXXXXXXX). Returns null if it can't. */
export function toE164(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const digits = trimmed.replace(/\D/g, "");
  if (trimmed.startsWith("+") && digits.length >= 10 && digits.length <= 15) return `+${digits}`;
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  return null;
}

/** "Fri, Dec 4, 8:00 PM – 11:00 PM" in the booking's time zone. */
export function formatTimeRange(start: Date, end: Date, timeZone: string) {
  const day = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone }).format(start);
  const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone });
  const sameDay =
    new Intl.DateTimeFormat("en-CA", { timeZone }).format(start) === new Intl.DateTimeFormat("en-CA", { timeZone }).format(end);
  const endLabel = sameDay
    ? time.format(end)
    : `${new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone }).format(end)} ${time.format(end)}`;
  return `${day}, ${time.format(start)} – ${endLabel}`;
}

export function isValidTimeZone(tz: string) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}
