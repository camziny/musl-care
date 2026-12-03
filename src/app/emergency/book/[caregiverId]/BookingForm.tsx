"use client";

import { useFormState } from "react-dom";
import { PendingButton } from "@/components/ui/PendingButton";
import { Label, NativeSelect, Textarea, fieldClass } from "@/components/ui/Field";
import { TimeframeFields } from "@/components/emergency/TimeframeFields";
import { ErrorBanner } from "@/components/emergency/EmergencyBadges";
import type { BookingFormState } from "@/app/actions/emergency";

type CareRequest = { id: number; title: string; address: string | null; city: string | null; state: string | null; phoneNumber: string | null };

export function BookingForm({
  action,
  caregiverId,
  caregiverFirstName,
  careRequests,
  defaultStart,
  defaultEnd,
  feeLabel,
}: {
  action: (state: BookingFormState, formData: FormData) => Promise<BookingFormState>;
  caregiverId: number;
  caregiverFirstName: string;
  careRequests: CareRequest[];
  defaultStart?: string;
  defaultEnd?: string;
  feeLabel: string;
}) {
  const [state, formAction] = useFormState(action, {});
  const latest = careRequests[0];
  const defaultAddress = latest ? [latest.address, latest.city, latest.state].filter(Boolean).join(", ") : "";

  return (
    <form action={formAction} className="space-y-6">
      <ErrorBanner message={state.error} />
      <input type="hidden" name="caregiverId" value={caregiverId} />

      <TimeframeFields defaultStart={defaultStart} defaultEnd={defaultEnd} />

      <div>
        <Label htmlFor="careRequestId" required>Your care details</Label>
        <NativeSelect id="careRequestId" name="careRequestId" defaultValue={latest?.id} required>
          {careRequests.map((r) => (
            <option key={r.id} value={r.id}>{r.title}</option>
          ))}
        </NativeSelect>
        <p className="mt-1 text-xs text-muted-foreground">Shared with {caregiverFirstName} so they know who they&apos;ll be caring for.</p>
      </div>

      <div>
        <Label htmlFor="address" required>Address where care is needed</Label>
        <input id="address" name="address" defaultValue={defaultAddress} autoComplete="street-address" className={fieldClass} required />
        <p className="mt-1 text-xs text-muted-foreground">Only shared once {caregiverFirstName} accepts.</p>
      </div>

      <div>
        <Label htmlFor="phone" required>Your mobile number</Label>
        <input id="phone" name="phone" type="tel" defaultValue={latest?.phoneNumber ?? ""} autoComplete="tel" className={fieldClass} required />
        <p className="mt-1 text-xs text-muted-foreground">We&apos;ll text you updates, and share it with {caregiverFirstName} once you both sign the code of conduct.</p>
      </div>

      <div>
        <Label htmlFor="notes">Anything they should know?</Label>
        <Textarea id="notes" name="notes" placeholder="Allergies, bedtime routines, parking, door codes (shared after acceptance)…" />
      </div>

      <div className="rounded-md border bg-muted/40 p-4 text-sm">
        <p className="font-medium">{feeLabel} flat fee, held on your card</p>
        <p className="mt-1 text-muted-foreground">
          Your card is only charged once the job is complete. If {caregiverFirstName} declines or doesn&apos;t respond, the hold is released.
        </p>
      </div>

      <PendingButton pendingText="Booking…" className="w-full" size="lg">
        Book this caregiver now
      </PendingButton>
    </form>
  );
}
