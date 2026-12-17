export const ROUTES = {
  signIn: "/sign-in",
  signUp: "/sign-up",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  caregiverRegister: "/caregivers/register",
  myCaregiverProfile: "/caregivers/me",
  findCare: "/care-seeker",
  emergency: "/emergency",
  emergencyBookings: "/emergency/bookings",
  emergencyCaregiverDashboard: "/caregivers/me/emergency",
} as const;

/** Sign-in URL that sends the user back to `returnTo` afterwards. */
export function signInUrl(returnTo: string) {
  return `${ROUTES.signIn}?redirect_url=${encodeURIComponent(returnTo)}`;
}

export function safeReturnTo(value: string | string[] | undefined) {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//") ? value : "/";
}
