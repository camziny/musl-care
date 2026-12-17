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

/** `path` with a `redirect_url` that sends the user back to `returnTo` afterwards. */
export function withReturnTo(path: string, returnTo: string) {
  return returnTo === "/" ? path : `${path}?redirect_url=${encodeURIComponent(returnTo)}`;
}

export function signInUrl(returnTo: string) {
  return withReturnTo(ROUTES.signIn, returnTo);
}

export function safeReturnTo(value: string | string[] | undefined) {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//") ? value : "/";
}
