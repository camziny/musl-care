import { ResetPasswordForm } from "@/components/auth/AuthForms";

export default function ResetPasswordPage({ searchParams }: { searchParams: { token?: string; error?: string } }) {
  return <ResetPasswordForm token={searchParams.error ? null : searchParams.token ?? null} />;
}
