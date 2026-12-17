import { redirect } from "next/navigation";
import { SignInForm } from "@/components/auth/AuthForms";
import { safeReturnTo } from "@/lib/routes";
import { getSession } from "@/server/session";

export default async function SignInPage({ searchParams }: { searchParams: { redirect_url?: string } }) {
  const returnTo = safeReturnTo(searchParams.redirect_url);
  if (await getSession()) redirect(returnTo);
  return <SignInForm returnTo={returnTo} />;
}
