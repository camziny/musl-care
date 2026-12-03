"use client";
import { fieldClass } from "@/components/ui/Field";
import { useEffect } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import { SimpleUploadButton } from "@/components/ui/SimpleUploadButton";

type FormState = { ok: boolean; message?: string };

export default function ClientBusinessForm({ submitAction }: { submitAction: (state: FormState, formData: FormData) => Promise<FormState> }) {
  const router = useRouter();
  const [state, formAction] = useFormState(submitAction, { ok: false } as FormState);
  const { pending } = useFormStatus();

  useEffect(() => {
    if (state?.ok) {
      router.push("/businesses");
    }
  }, [state?.ok, router]);

  return (
    <form action={formAction} className="space-y-6">
      {state?.message ? (
        <div className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{state.message}</div>
      ) : null}
      <fieldset className="space-y-3">
        <div>
          <label className="block text-sm font-medium mb-1">Business Name</label>
          <input name="name" required className={fieldClass} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Owner&apos;s Name</label>
          <input name="ownerName" className={fieldClass} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Category</label>
          <select name="category" required className={fieldClass}>
            <option>Daycare</option>
            <option>Tutoring</option>
            <option>Senior recreation</option>
            <option>Products</option>
            <option>Clothing & Accessories</option>
            <option>Catering</option>
            <option>Food/restaurant</option>
            <option>Umrah/Hajj booking</option>
            <option>Legal services</option>
            <option>Therapists</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Description</label>
          <textarea name="description" rows={5} className={fieldClass} />
        </div>
      </fieldset>
      <fieldset className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium mb-1">Address (optional)</label>
          <input name="addressLine" className={fieldClass} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">City</label>
          <input name="city" className={fieldClass} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">State</label>
          <input name="state" className={fieldClass} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Zip</label>
          <input name="zip" className={fieldClass} />
        </div>
      </fieldset>
      <fieldset className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium mb-1">Website</label>
          <input name="website" type="url" className={fieldClass} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Contact Email</label>
          <input name="contactEmail" type="email" className={fieldClass} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Contact Phone</label>
          <input name="contactPhone" className={fieldClass} />
        </div>
      </fieldset>
      <fieldset className="space-y-3">
        <label className="block text-sm font-medium mb-1">Upload Logo or Image</label>
        <input type="hidden" name="imageUrl" />
        <SimpleUploadButton inputId="imageUrl" />
      </fieldset>
      <fieldset className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isMuslimOwned" /> Muslim-owned</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isArabOwned" /> Arab-owned</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isSouthAsianOwned" /> South Asian-owned</label>
      </fieldset>
      <SubmitButton pending={pending} />
    </form>
  );
}

function SubmitButton({ pending }: { pending: boolean }) {
  return (
    <button type="submit" className="w-full rounded-md bg-primary text-primary-foreground py-2.5 text-sm font-medium hover:bg-primary/90 disabled:opacity-50" disabled={pending}>
      {pending ? "Submitting..." : "Submit for Review"}
    </button>
  );
}


