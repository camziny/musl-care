import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { signInUrl } from "@/lib/routes";
import { auth } from "@/server/auth";
import { db } from "@/server/db/schema";

export type Session = typeof auth.$Infer.Session;

export const getSession = cache((): Promise<Session | null> => auth.api.getSession({ headers: headers() }));

export async function requireUser() {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");
  return session.user;
}

export async function requireUserOrRedirect(returnTo: string) {
  const session = await getSession();
  if (!session) redirect(signInUrl(returnTo));
  return session.user;
}

/** The signed-in user's `users` row, or null when signed out or the row is missing. */
export const getDbUser = cache(async () => {
  const session = await getSession();
  if (!session) return null;
  return (await db.query.users.findFirst({ where: (m, { eq }) => eq(m.authUserId, session.user.id) })) ?? null;
});

/**
 * The signed-in user's `users` row and session user. Signed out: redirects to sign-in when
 * `returnTo` is given, else throws "Unauthorized". A missing row throws "User not found".
 */
export async function requireDbUser(returnTo?: string) {
  const sessionUser = returnTo ? await requireUserOrRedirect(returnTo) : await requireUser();
  const dbUser = await getDbUser();
  if (!dbUser) throw new Error("User not found");
  return { dbUser, sessionUser };
}
