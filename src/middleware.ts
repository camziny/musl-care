import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import { signInUrl } from "@/lib/routes";

export function middleware(request: NextRequest) {
  if (getSessionCookie(request)) return NextResponse.next();
  const { pathname, search } = request.nextUrl;
  return NextResponse.redirect(new URL(signInUrl(pathname + search), request.url));
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
