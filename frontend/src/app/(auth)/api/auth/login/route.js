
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

    if (
      typeof body.email !== "string" ||
      !body.email.trim() ||
      typeof body.password !== "string" ||
      !body.password
    ) {
      return NextResponse.json(
        { message: "Email and password are required" },
        { status: 400 }
      );
    }

    const baseUrl = backendUrl.replace(/\/+$/, "");

    // First request a CSRF token from Spring Security.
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
        { message: "Unable to initialize secure login" },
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

    // Submit login with the CSRF cookie and matching header.
    const backendResponse = await fetch(
      `${baseUrl}/api/auth/login`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Cookie: `${CSRF_COOKIE_NAME}=${csrfToken}`,
          "X-XSRF-TOKEN": csrfToken,
        },
        body: JSON.stringify({
          email: body.email.trim(),
          password: body.password,
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      }
    );

    const data = await backendResponse.json().catch(
      () => null
    );

    if (!backendResponse.ok) {
      return NextResponse.json(
        {
          message:
            data?.message || "Invalid email or password",
        },
        { status: backendResponse.status }
      );
    }

    if (!data?.user?.id || !data?.user?.role) {
      return NextResponse.json(
        { message: "Invalid login response from backend" },
        { status: 502 }
      );
    }

    const loginCookies = getSetCookies(
      backendResponse.headers
    );

    const jwtCookie = loginCookies.find((cookie) =>
      cookie.trim().startsWith(`${COOKIE_NAME}=`)
    );

    const jwtToken = jwtCookie
      ? getCookieValue([jwtCookie], COOKIE_NAME)
      : null;

    if (!jwtToken) {
      return NextResponse.json(
        { message: "Authentication token was not received" },
        { status: 502 }
      );
    }

    const response = NextResponse.json(data, {
      status: 200,
      headers: {
        "Cache-Control": "no-store, private",
      },
    });

    // JWT remains inaccessible to browser JavaScript.
    response.cookies.set(COOKIE_NAME, jwtToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge:
        Number(process.env.JWT_EXPIRATION_MINUTES || 30) *
        60,
    });

    // The frontend needs this cookie to send CSRF headers
    // with subsequent state-changing requests.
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
    console.error("Login API error:", error);

    const isTimeout = error.name === "TimeoutError";

    return NextResponse.json(
      {
        message: isTimeout
          ? "Login request timed out"
          : "Unable to connect to the login server",
      },
      { status: isTimeout ? 504 : 502 }
    );
  }
}
