"use client";
import { useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { ROUTES, withReturnTo } from "@/lib/routes";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Field";

type Submit = (form: FormData) => Promise<string | null>;

function AuthShell({ title, description, children }: { title: string; description?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-sm px-4 py-16">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      {description && <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>}
      {children}
    </div>
  );
}

function AuthLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="underline underline-offset-4 hover:text-foreground">
      {children}
    </Link>
  );
}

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
    <AuthShell title={title} description={description}>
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
    </AuthShell>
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

/** After sign-in or sign-up: the error message to show, or null after sending the user to `returnTo`. */
function useFinishAuth(returnTo: string) {
  const router = useRouter();
  return (error: { message?: string } | null, fallback: string) => {
    if (error) return error.message ?? fallback;
    router.push(returnTo);
    router.refresh();
    return null;
  };
}

export function SignInForm({ returnTo }: { returnTo: string }) {
  const finish = useFinishAuth(returnTo);
  return (
    <AuthForm
      title="Sign in"
      submitLabel="Sign in"
      onSubmit={async (form) => {
        const { error } = await authClient.signIn.email({ email: text(form, "email"), password: text(form, "password") });
        return finish(error, "Could not sign in.");
      }}
      footer={
        <>
          <p>
            <AuthLink href={ROUTES.forgotPassword}>Forgot your password?</AuthLink>
          </p>
          <p>
            No account?{" "}
            <AuthLink href={withReturnTo(ROUTES.signUp, returnTo)}>Sign up</AuthLink>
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
  const finish = useFinishAuth(returnTo);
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
        return finish(error, "Could not sign up.");
      }}
      footer={
        <p>
          Already have an account?{" "}
          <AuthLink href={withReturnTo(ROUTES.signIn, returnTo)}>Sign in</AuthLink>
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
    return <AuthShell title="Check your email" description="If an account uses that email, we sent a link to reset the password." />;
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
          <AuthLink href={ROUTES.signIn}>Back to sign in</AuthLink>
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
      <AuthShell
        title="Link expired"
        description={
          <>
            This reset link is invalid or has expired. <AuthLink href={ROUTES.forgotPassword}>Request a new one</AuthLink>.
          </>
        }
      />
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
