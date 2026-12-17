"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { ROUTES } from "@/lib/routes";
import { AccountMenu, useSignOut, type AccountUser } from "@/components/auth/AccountMenu";

const navItems = [
  { href: "/caregivers", label: "Caregivers" },
  { href: "/emergency", label: "Emergency care" },
  { href: "/jobs", label: "Jobs" },
  { href: "/forum", label: "Forum" },
  { href: "/businesses", label: "Directory" },
  { href: "/about", label: "About" },
];

export function TopNav({ user, hasCaregiverProfile = false }: { user: AccountUser | null; hasCaregiverProfile?: boolean }) {
  const [isOpen, setIsOpen] = useState(false);
  const signOut = useSignOut();
  const pathname = usePathname();

  useEffect(() => setIsOpen(false), [pathname]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const profileLink = hasCaregiverProfile
    ? { href: ROUTES.myCaregiverProfile, label: "My profile" }
    : { href: ROUTES.caregiverRegister, label: "Become a caregiver" };

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link href="/" className="text-base font-semibold tracking-tight">
            AyaCare
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-md px-3 py-2 text-sm transition-colors",
                  isActive(item.href) ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link href={profileLink.href}>{profileLink.label}</Link>
              </Button>
              <Button asChild size="sm">
                <Link href={ROUTES.findCare}>Find care</Link>
              </Button>
              <AccountMenu user={user} />
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link href={ROUTES.signIn}>Sign in</Link>
              </Button>
              <Button asChild size="sm">
                <Link href={ROUTES.findCare}>Find care</Link>
              </Button>
            </>
          )}
        </div>

        <button
          onClick={() => setIsOpen((v) => !v)}
          className="-mr-2 rounded-md p-2 text-muted-foreground hover:text-foreground md:hidden"
          aria-label={isOpen ? "Close menu" : "Open menu"}
          aria-expanded={isOpen}
        >
          {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {isOpen && (
        <div className="border-t bg-background md:hidden">
          <nav className="mx-auto flex max-w-6xl flex-col px-4 py-3">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-md px-2 py-2.5 text-sm",
                  isActive(item.href) ? "font-medium text-foreground" : "text-muted-foreground"
                )}
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-3 flex flex-col gap-2 border-t pt-4">
              <Button asChild>
                <Link href={ROUTES.findCare}>Find care</Link>
              </Button>
              {user ? (
                <>
                  <Button asChild variant="outline">
                    <Link href={profileLink.href}>{profileLink.label}</Link>
                  </Button>
                  <p className="truncate pt-2 text-center text-xs text-muted-foreground">{user.email}</p>
                  <Button variant="ghost" onClick={signOut}>
                    Sign out
                  </Button>
                </>
              ) : (
                <Button asChild variant="outline">
                  <Link href={ROUTES.signIn}>Sign in</Link>
                </Button>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
