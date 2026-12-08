
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const COOKIE_NAME =
  process.env.AUTH_COOKIE_NAME || "medichannel_token";

const CSRF_COOKIE_NAME = "XSRF-TOKEN";

function getSetCookies(headers) {
  if (typeof headers.getSetCookie === "function") {
    return headers.getSetCookie();
  }

  const combined = headers.get("set-cookie");
  return combined ? [combined] : [];
}

function getCookieValue(setCookies, cookieName) {
  const prefix = `${cookieName}=`;

  for (const cookie of setCookies) {
    const parts = cookie.split(";");

    for (const part of parts) {
      const trimmed = part.trim();

      if (trimmed.startsWith(prefix)) {
        return trimmed.slice(prefix.length);
      }
    }
  }

  return null;
}

export async function POST(request) {
  const backendUrl = process.env.BACKEND_API_URL;

  if (!backendUrl) {
    return NextResponse.json(
      { message: "Backend API URL is not configured" },
      { status: 500 }
    );
  }

  try {
    const body = await request.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { message: "Invalid registration data" },
        { status: 400 }
      );
    }

    const baseUrl = backendUrl.replace(/\/+$/, "");

    // Initialize the Spring Security CSRF token.
    const csrfResponse = await fetch(
      `${baseUrl}/api/auth/csrf`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      }
    );

    if (!csrfResponse.ok) {
      return NextResponse.json(
        { message: "Unable to initialize secure registration" },
        { status: 502 }
      );
    }

    const csrfCookies = getSetCookies(
      csrfResponse.headers
    );

    const csrfToken = getCookieValue(
      csrfCookies,
      CSRF_COOKIE_NAME
    );

    if (!csrfToken) {
      return NextResponse.json(
        { message: "CSRF token was not received" },
        { status: 502 }
      );
    }

    // Submit registration with the matching CSRF cookie/header.
    const backendResponse = await fetch(
      `${baseUrl}/api/auth/register`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Cookie: `${CSRF_COOKIE_NAME}=${csrfToken}`,
          "X-XSRF-TOKEN": csrfToken,
        },
        body: JSON.stringify(body),
        cache: "no-store",
        signal: AbortSignal.timeout(20000),
      }
    );

    const data = await backendResponse.json().catch(
      () => null
    );

    if (!backendResponse.ok) {
      return NextResponse.json(
        {
          message:
            data?.message || "Registration failed",
        },
        { status: backendResponse.status }
      );
    }

    const backendCookies = getSetCookies(
      backendResponse.headers
    );

    const jwtToken = getCookieValue(
      backendCookies,
      COOKIE_NAME
    );

    if (!jwtToken) {
      return NextResponse.json(
        {
          message:
            "Registration succeeded, but the authentication token was not received",
        },
        { status: 502 }
      );
    }

    const response = NextResponse.json(data, {
      status: backendResponse.status,
      headers: {
        "Cache-Control": "no-store, private",
      },
    });

    // Keep the authentication token inaccessible to JavaScript.
    response.cookies.set(COOKIE_NAME, jwtToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge:
        Number(process.env.JWT_EXPIRATION_MINUTES || 30) *
        60,
    });

    // Allow the browser to send the CSRF header on later requests.
    response.cookies.set(
      CSRF_COOKIE_NAME,
      csrfToken,
      {
        httpOnly: false,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24,
      }
    );

    return response;
  } catch (error) {
    console.error("Registration API error:", error);

    const isTimeout = error.name === "TimeoutError";

    return NextResponse.json(
      {
        message: isTimeout
          ? "Registration request timed out"
          : "Unable to connect to the registration server",
      },
      { status: isTimeout ? 504 : 502 }
    );
  }
}
