"use client";

import { useEffect } from "react";
import { useFormState } from "react-dom";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { PendingButton } from "@/components/ui/PendingButton";
import { FormSection, Label, StickyActions, fieldClass } from "@/components/ui/Field";
import { SimpleUploadButton } from "@/components/ui/SimpleUploadButton";
import LanguageSelect from "@/components/ui/LanguageSelect";
import SectSelect from "@/components/ui/SectSelect";
import EthnicBackgroundSelect from "@/components/ui/EthnicBackgroundSelect";
import SelectAvailability from "@/components/caregivers/SelectAvailability";
import type { FormState } from "./page";

export default function ClientRegisterForm({
  registerAction,
  caregiverMode,
}: {
  registerAction: (state: FormState, formData: FormData) => Promise<FormState>;
  caregiverMode: "standard" | "emergency_only";
}) {
  const router = useRouter();
  const initialState = { ok: false, message: undefined } as FormState;
  const [state, formAction] = useFormState(registerAction, initialState);

  useEffect(() => {
    if (state?.ok) {
      toast.success("Profile created");
      router.push(state.redirectTo ?? "/caregivers");
    } else if (state?.message) {
      toast.error(state.message);
    }
  }, [state?.ok, state?.message, state?.redirectTo, router]);

  return (
    <form id="caregiver-form" action={formAction} method="post">
      <input type="hidden" name="caregiverMode" value={caregiverMode} />
      {state?.message && (
        <div className="mb-8 rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{state.message}</div>
      )}
      <FormSection title="Profile Image">
        <input type="hidden" name="imageUrl" />
        <SimpleUploadButton inputId="imageUrl" />
      </FormSection>
      <FormSection title="Basic Info">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="name" required>Full Name</Label>
            <input id="name" name="name" autoComplete="name" className={fieldClass} required />
          </div>
          <div>
            <Label htmlFor="phoneNumber" required>Phone Number</Label>
            <input id="phoneNumber" name="phoneNumber" type="tel" inputMode="tel" pattern="[0-9()+\-\.\s]{7,}" title="Enter a valid phone" autoComplete="tel" className={fieldClass} required />
          </div>
        </div>
        <div>
          <Label htmlFor="description" required>About You</Label>
          <textarea id="description" name="description" className={fieldClass} rows={4} required />
        </div>
      </FormSection>
      <FormSection title="Address">
        <div>
          <Label htmlFor="address">Address</Label>
          <input id="address" name="address" autoComplete="street-address" className={fieldClass} />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="city">City</Label>
            <input id="city" name="city" autoComplete="address-level2" className={fieldClass} />
          </div>
          <div>
            <Label htmlFor="state">State</Label>
            <input id="state" name="state" autoComplete="address-level1" className={fieldClass} />
          </div>
          <div>
            <Label htmlFor="postalCode">Postal Code</Label>
            <input id="postalCode" name="postalCode" autoComplete="postal-code" className={fieldClass} />
          </div>
          <div>
            <Label htmlFor="country">Country</Label>
            <input id="country" name="country" autoComplete="country-name" className={fieldClass} />
          </div>
        </div>
      </FormSection>
      <FormSection title="Background">
        <div>
          <Label>Languages</Label>
          <LanguageSelect inputId="languages" />
          <input type="hidden" id="languages" name="languages" />
        </div>
        <div>
          <Label>Sect</Label>
          <SectSelect inputId="sect" />
          <input type="hidden" id="sect" name="sect" />
        </div>
        <div>
          <Label>Ethnic Background</Label>
          <EthnicBackgroundSelect inputId="ethnicBackground" />
          <input type="hidden" id="ethnicBackground" name="ethnicBackground" />
        </div>
      </FormSection>
      <FormSection title="Rates">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="hourlyRateMin">Hourly Rate (Min)</Label>
            <input id="hourlyRateMin" name="hourlyRateMin" type="number" inputMode="decimal" min="0" step="0.5" className={fieldClass} />
          </div>
          <div>
            <Label htmlFor="hourlyRateMax">Hourly Rate (Max)</Label>
            <input id="hourlyRateMax" name="hourlyRateMax" type="number" inputMode="decimal" min="0" step="0.5" className={fieldClass} />
          </div>
        </div>
      </FormSection>
      <FormSection title="Availability">
        <SelectAvailability inputId="availability" />
        <input type="hidden" id="availability" name="availability" />
      </FormSection>
      <StickyActions className="mt-2">
        <PendingButton pendingText="Submitting..." className="w-full sm:w-auto">Create Profile</PendingButton>
      </StickyActions>
    </form>
  );
}
