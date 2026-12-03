export const ROUTES = {
  signIn: "/sign-in",
  signUp: "/sign-up",
  caregiverRegister: "/caregivers/register",
  myCaregiverProfile: "/caregivers/me",
  findCare: "/care-seeker",
} as const;

/** Sign-in URL that sends the user back to `returnTo` afterwards. */
export function signInUrl(returnTo: string) {
  return `${ROUTES.signIn}?redirect_url=${encodeURIComponent(returnTo)}`;
}
