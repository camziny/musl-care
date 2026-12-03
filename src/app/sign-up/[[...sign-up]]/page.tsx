import { ROUTES, signInUrl } from "@/lib/routes";
import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <div className="flex justify-center px-4 py-16">
      <SignUp path={ROUTES.signUp} signInUrl={ROUTES.signIn} />
    </div>
  );
}
