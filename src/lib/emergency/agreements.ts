import { AGREEMENT_VERSION } from "./config";

export type AgreementType = "caregiver_legal" | "caregiver_conduct" | "family_conduct";

/**
 * DRAFT agreement text written as a placeholder. It has NOT been reviewed by a lawyer and
 * must be replaced with client-approved language before launch. Bump AGREEMENT_VERSION
 * whenever the text changes so existing signatures stay tied to what was actually signed.
 */
export const AGREEMENTS: Record<AgreementType, { title: string; version: string; body: string[] }> = {
  caregiver_legal: {
    title: "Caregiver Services Agreement",
    version: AGREEMENT_VERSION,
    body: [
      "I am an independent provider of care services and not an employee of Ayah.",
      "I am responsible for reporting my own earnings and paying any taxes owed on them.",
      "I consent to the background check and verification Ayah requires, and I understand Ayah may remove me from the platform based on its results.",
      "Payment for emergency bookings is processed by Ayah's payment provider and paid out to the account I connect.",
      "I will keep all family information confidential and use it only to provide the booked care.",
    ],
  },
  caregiver_conduct: {
    title: "Caregiver Code of Conduct",
    version: AGREEMENT_VERSION,
    body: [
      "I will arrive on time and stay for the full booked time frame.",
      "I will never leave a child or adult in my care unattended or with anyone not approved by the family.",
      "I will not use alcohol, drugs, or tobacco while providing care.",
      "I will follow the family's instructions on meals, medication, routines, and house rules.",
      "In an emergency I will call 911 first and then contact the family immediately.",
      "Last-minute jobs with families I meet through Ayah will be booked through Ayah.",
    ],
  },
  family_conduct: {
    title: "Family Code of Conduct",
    version: AGREEMENT_VERSION,
    body: [
      "I will provide accurate information about who needs care, their needs, and any medical conditions or allergies.",
      "I will share emergency contacts and any instructions the caregiver needs before I leave.",
      "I will treat the caregiver with respect and provide a safe environment.",
      "I will return by the booked end time, or arrange an extension with the caregiver directly.",
      "I authorize Ayah to charge the held payment when the job is complete or at the booked end time.",
    ],
  },
};
