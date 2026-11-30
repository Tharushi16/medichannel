import { NextResponse } from "next/server";

const protectedPrefixes = ["/admin", "/manager", "/doctor", "/patient"];

export function middleware(request) {
  const pathname = request.nextUrl.pathname;
  const isProtected = protectedPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (!isProtected) return NextResponse.next();

  const cookieName = process.env.AUTH_COOKIE_NAME || "medichannel_token";
  const token = request.cookies.get(cookieName)?.value;

  if (!token) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("reason", "session-expired");
    return NextResponse.redirect(loginUrl);
  }

  const response = NextResponse.next();

  // Prevent browsers from restoring sensitive dashboard screens from the
  // back/forward cache after the authentication cookie has been cleared.
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  response.headers.set("Pragma", "no-cache");

  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/manager/:path*", "/doctor/:path*", "/patient/:path*"]
};
