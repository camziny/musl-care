import { ROUTES } from "@/lib/routes";
import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <div className="flex justify-center px-4 py-16">
      <SignIn path={ROUTES.signIn} signUpUrl={ROUTES.signUp} />
    </div>
  );
}
