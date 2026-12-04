
import { NextResponse } from "next/server";

const ROLE_ROUTES = [
  { prefix: "/admin", role: "ADMIN" },
  { prefix: "/manager", role: "MANAGER" },
  { prefix: "/doctor", role: "DOCTOR" },
  { prefix: "/cashier", role: "CASHIER" },
  { prefix: "/pharmacy", role: "PHARMACY" },
  { prefix: "/patient", role: "CUSTOMER" },
];

const LOGIN_ROUTES = {
  ADMIN: "/admin/login",
  MANAGER: "/manager/login",
  DOCTOR: "/doctor/login",
  CASHIER: "/cashier/login",
  PHARMACY: "/pharmacy/login",
  CUSTOMER: "/patient/login",
};

const PUBLIC_PATHS = new Set([
  "/login",
  "/register",
  "/patient/login",
  "/patient/register",
  "/admin/login",
  "/manager/login",
  "/doctor/login",
  "/cashier/login",
  "/pharmacy/login",
  "/forbidden",
]);

function normalisePath(path) {
  return path.length > 1
    ? path.replace(/\/+$/, "")
    : path;
}

function getRouteRule(pathname) {
  return ROLE_ROUTES.find(
    ({ prefix }) =>
      pathname === prefix ||
      pathname.startsWith(`${prefix}/`)
  );
}

function redirectToLogin(request, role) {
  const loginPath = LOGIN_ROUTES[role] || "/login";
  const url = new URL(loginPath, request.url);

  url.searchParams.set("reason", "session-expired");
  url.searchParams.set(
    "next",
    request.nextUrl.pathname + request.nextUrl.search
  );

  return NextResponse.redirect(url);
}

function redirectToForbidden(request) {
  return NextResponse.redirect(
    new URL("/forbidden", request.url)
  );
}

export async function middleware(request) {
  const pathname = normalisePath(request.nextUrl.pathname);

  // Allow public login and registration pages.
  if (PUBLIC_PATHS.has(pathname)) {
    return NextResponse.next();
  }

  const rule = getRouteRule(pathname);

  if (!rule) {
    return NextResponse.next();
  }

  const cookieName =
    process.env.AUTH_COOKIE_NAME || "medichannel_token";

  const token = request.cookies.get(cookieName)?.value;

  if (!token) {
    return redirectToLogin(request, rule.role);
  }

  const backendUrl = process.env.BACKEND_API_URL;

  if (!backendUrl) {
    console.error("BACKEND_API_URL is not configured");

    return NextResponse.json(
      { message: "Backend API URL is not configured" },
      { status: 500 }
    );
  }

  try {
    const response = await fetch(
      `${backendUrl.replace(/\/+$/, "")}/api/auth/me`,
      {
        method: "GET",
        headers: {
          Cookie: `${cookieName}=${token}`,
          Accept: "application/json",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      }
    );

    if (response.status === 401) {
      return redirectToLogin(request, rule.role);
    }

    if (response.status === 403) {
      return redirectToForbidden(request);
    }

    if (!response.ok) {
      console.error(
        "Backend authentication failed:",
        response.status
      );

      return NextResponse.json(
        { message: "Authentication service unavailable" },
        { status: 503 }
      );
    }

    const user = await response.json();

    if (!user?.role) {
      return redirectToLogin(request, rule.role);
    }

    if (user.role !== rule.role) {
      return redirectToForbidden(request);
    }

    const nextResponse = NextResponse.next();

    nextResponse.headers.set(
      "Cache-Control",
      "private, no-store"
    );

    return nextResponse;
  } catch (error) {
    console.error(
      "Middleware authentication error:",
      error
    );

    return NextResponse.json(
      { message: "Authentication service unavailable" },
      { status: 503 }
    );
  }
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/manager/:path*",
    "/doctor/:path*",
    "/cashier/:path*",
    "/pharmacy/:path*",
    "/patient/:path*",
  ],
};
