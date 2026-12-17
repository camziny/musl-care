import "server-only";
import { headers } from "next/headers";
import { cache } from "react";
import { auth } from "@/server/auth";

export type Session = typeof auth.$Infer.Session;
export type SessionUser = Session["user"];

export const getSession = cache((): Promise<Session | null> => auth.api.getSession({ headers: headers() }));

export async function requireUser(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");
  return session.user;
}
