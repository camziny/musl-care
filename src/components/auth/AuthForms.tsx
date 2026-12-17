"use client";
import { useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { ROUTES } from "@/lib/routes";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Field";

type Submit = (form: FormData) => Promise<string | null>;

function AuthForm({
  title,
  description,
  submitLabel,
  onSubmit,
  children,
  footer,
}: {
  title: string;
  description?: string;
  submitLabel: string;
  onSubmit: Submit;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setError(await onSubmit(new FormData(event.currentTarget)));
    setPending(false);
  }

  return (
    <div className="mx-auto w-full max-w-sm px-4 py-16">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      {description && <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>}
      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        {children}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={pending}>
          {pending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {submitLabel}
        </Button>
      </form>
      {footer && <div className="mt-6 space-y-2 text-sm text-muted-foreground">{footer}</div>}
    </div>
  );
}

function Field({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <Label htmlFor={props.name}>{label}</Label>
      <Input id={props.name} required {...props} />
    </div>
  );
}

const text = (form: FormData, name: string) => String(form.get(name) ?? "");
const withReturnTo = (path: string, returnTo: string) =>
  returnTo === "/" ? path : `${path}?redirect_url=${encodeURIComponent(returnTo)}`;

export function SignInForm({ returnTo }: { returnTo: string }) {
  const router = useRouter();
  return (
    <AuthForm
      title="Sign in"
      submitLabel="Sign in"
      onSubmit={async (form) => {
        const { error } = await authClient.signIn.email({ email: text(form, "email"), password: text(form, "password") });
        if (error) return error.message ?? "Could not sign in.";
        router.push(returnTo);
        router.refresh();
        return null;
      }}
      footer={
        <>
          <p>
            <Link href={ROUTES.forgotPassword} className="underline underline-offset-4 hover:text-foreground">
              Forgot your password?
            </Link>
          </p>
          <p>
            No account?{" "}
            <Link href={withReturnTo(ROUTES.signUp, returnTo)} className="underline underline-offset-4 hover:text-foreground">
              Sign up
            </Link>
          </p>
        </>
      }
    >
      <Field label="Email" name="email" type="email" autoComplete="email" />
      <Field label="Password" name="password" type="password" autoComplete="current-password" />
    </AuthForm>
  );
}

export function SignUpForm({ returnTo }: { returnTo: string }) {
  const router = useRouter();
  return (
    <AuthForm
      title="Create an account"
      submitLabel="Sign up"
      onSubmit={async (form) => {
        const { error } = await authClient.signUp.email({
          name: text(form, "name"),
          email: text(form, "email"),
          password: text(form, "password"),
        });
        if (error) return error.message ?? "Could not sign up.";
        router.push(returnTo);
        router.refresh();
        return null;
      }}
      footer={
        <p>
          Already have an account?{" "}
          <Link href={withReturnTo(ROUTES.signIn, returnTo)} className="underline underline-offset-4 hover:text-foreground">
            Sign in
          </Link>
        </p>
      }
    >
      <Field label="Name" name="name" autoComplete="name" />
      <Field label="Email" name="email" type="email" autoComplete="email" />
      <Field label="Password" name="password" type="password" autoComplete="new-password" minLength={8} />
    </AuthForm>
  );
}

export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  if (sent) {
    return (
      <div className="mx-auto w-full max-w-sm px-4 py-16">
        <h1 className="text-2xl font-semibold tracking-tight">Check your email</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">If an account uses that email, we sent a link to reset the password.</p>
      </div>
    );
  }
  return (
    <AuthForm
      title="Reset your password"
      description="We'll email you a link to choose a new password."
      submitLabel="Send link"
      onSubmit={async (form) => {
        const { error } = await authClient.requestPasswordReset({
          email: text(form, "email"),
          redirectTo: ROUTES.resetPassword,
        });
        if (error) return error.message ?? "Could not send the link.";
        setSent(true);
        return null;
      }}
      footer={
        <p>
          <Link href={ROUTES.signIn} className="underline underline-offset-4 hover:text-foreground">
            Back to sign in
          </Link>
        </p>
      }
    >
      <Field label="Email" name="email" type="email" autoComplete="email" />
    </AuthForm>
  );
}

export function ResetPasswordForm({ token }: { token: string | null }) {
  const router = useRouter();
  if (!token) {
    return (
      <div className="mx-auto w-full max-w-sm px-4 py-16">
        <h1 className="text-2xl font-semibold tracking-tight">Link expired</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          This reset link is invalid or has expired.{" "}
          <Link href={ROUTES.forgotPassword} className="underline underline-offset-4 hover:text-foreground">
            Request a new one
          </Link>
          .
        </p>
      </div>
    );
  }
  return (
    <AuthForm
      title="Choose a new password"
      submitLabel="Reset password"
      onSubmit={async (form) => {
        const { error } = await authClient.resetPassword({ newPassword: text(form, "password"), token });
        if (error) return error.message ?? "Could not reset the password.";
        router.push(ROUTES.signIn);
        return null;
      }}
    >
      <Field label="New password" name="password" type="password" autoComplete="new-password" minLength={8} />
    </AuthForm>
  );
}
