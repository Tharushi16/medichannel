import { NextResponse } from "next/server";

const roleRoutes = [
  { prefix: "/admin", roles: ["ADMIN"] },
  { prefix: "/manager", roles: ["MANAGER"] },
  { prefix: "/doctor", roles: ["DOCTOR"] },
  { prefix: "/cashier", roles: ["CASHIER"] },
  { prefix: "/pharmacy", roles: ["PHARMACY"] },
  { prefix: "/patient", roles: ["CUSTOMER"] }
];

// Registration must remain public because a new patient has no session yet.
const publicPaths = new Set(["/patient/register", "/patient/login"]);

function routeRule(pathname) {
  return roleRoutes.find(({ prefix }) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function redirectToLogin(request, reason) {
  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("reason", reason);
  loginUrl.searchParams.set("next", request.nextUrl.pathname);
  return NextResponse.redirect(loginUrl);
}

export async function middleware(request) {
  const pathname = request.nextUrl.pathname;
  if (publicPaths.has(pathname)) return NextResponse.next();

  const rule = routeRule(pathname);

  if (!rule) return NextResponse.next();

  const cookieName = process.env.AUTH_COOKIE_NAME || "medichannel_token";
  const token = request.cookies.get(cookieName)?.value;

  if (!token) return redirectToLogin(request, "session-expired");

  // The browser cookie is only a session credential. Ask the backend for the
  // authenticated role instead of trusting a client-controlled role value.
  const backendUrl = process.env.BACKEND_API_URL;
  if (!backendUrl) return redirectToLogin(request, "auth-service-unavailable");

  try {
    const authResponse = await fetch(`${backendUrl}/api/auth/me`, {
      headers: { Cookie: `${cookieName}=${token}` },
      cache: "no-store"
    });

    if (authResponse.status === 401 || authResponse.status === 403) {
      return redirectToLogin(request, "session-expired");
    }

    if (!authResponse.ok) return redirectToLogin(request, "auth-service-unavailable");

    const user = await authResponse.json();
    if (!rule.roles.includes(user.role)) {
      return NextResponse.redirect(new URL("/forbidden", request.url));
    }
  } catch {
    return redirectToLogin(request, "auth-service-unavailable");
  }

  const response = NextResponse.next();

  // Prevent browsers from restoring sensitive dashboard screens from the
  // back/forward cache after the authentication cookie has been cleared.
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  response.headers.set("Pragma", "no-cache");

  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/manager/:path*", "/doctor/:path*", "/cashier/:path*", "/pharmacy/:path*", "/patient/:path*"]
};

