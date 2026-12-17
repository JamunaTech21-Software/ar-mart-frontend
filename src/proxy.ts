import { NextResponse, type NextRequest } from "next/server";
import { publicAccountPages, signInPath } from "@/config/store";

/** Login cookie of the API. It stays 30 days; the token inside it is renewed by the API client. */
const LOGIN_COOKIE = "am_access";

/**
 * Guests who open an account page go straight to the login page and come back after signing in (AM-51).
 * This only looks whether there is a cookie. AccountGuard checks the login itself with the API.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (publicAccountPages.includes(pathname) || request.cookies.has(LOGIN_COOKIE)) return NextResponse.next();
  return NextResponse.redirect(new URL(signInPath(pathname + search), request.url));
}

export const config = { matcher: "/account/:path*" };
