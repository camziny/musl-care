"use client";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/Button";

export type AccountUser = { name: string; email: string };

export function useSignOut() {
  const router = useRouter();
  return async () => {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  };
}

export function AccountMenu({ user }: { user: AccountUser }) {
  const signOut = useSignOut();
  return (
    <details className="relative ml-2">
      <summary
        aria-label="Account"
        className="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-full border bg-muted text-sm font-medium [&::-webkit-details-marker]:hidden"
      >
        {(user.name || user.email).charAt(0).toUpperCase()}
      </summary>
      <div className="absolute right-0 mt-2 w-56 rounded-md border bg-background p-2 shadow-md">
        <div className="px-2 py-1.5">
          {user.name && <p className="truncate text-sm font-medium">{user.name}</p>}
          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
        </div>
        <Button variant="ghost" size="sm" className="mt-1 w-full justify-start" onClick={signOut}>
          Sign out
        </Button>
      </div>
    </details>
  );
}
