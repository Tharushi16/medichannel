
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const COOKIE_NAME =
  process.env.AUTH_COOKIE_NAME || "medichannel_token";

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

    if (!body.email || !body.password) {
      return NextResponse.json(
        { message: "Email and password are required" },
        { status: 400 }
      );
    }

    const baseUrl = backendUrl.replace(/\/+$/, "");

    const backendResponse = await fetch(
      `${baseUrl}/api/auth/login`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          email: body.email.trim(),
          password: body.password,
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      }
    );

    const data = await backendResponse.json().catch(() => null);

    if (!backendResponse.ok) {
      return NextResponse.json(
        {
          message:
            data?.message || "Invalid email or password",
        },
        { status: backendResponse.status }
      );
    }

    // Spring Boot returns LoginResponse containing user.
    if (!data?.user?.id || !data?.user?.role) {
      return NextResponse.json(
        { message: "Invalid login response from backend" },
        { status: 502 }
      );
    }

    // Read the JWT cookie from Spring Boot.
    const setCookies =
      typeof backendResponse.headers.getSetCookie === "function"
        ? backendResponse.headers.getSetCookie()
        : [backendResponse.headers.get("set-cookie")].filter(Boolean);

    const jwtCookie = setCookies.find((cookie) =>
      cookie.startsWith(`${COOKIE_NAME}=`)
    );

    if (!jwtCookie) {
      return NextResponse.json(
        { message: "Authentication token was not received" },
        { status: 502 }
      );
    }

    const cookieValue = jwtCookie
      .slice(COOKIE_NAME.length + 1)
      .split(";")[0];

    if (!cookieValue) {
      return NextResponse.json(
        { message: "Authentication token is empty" },
        { status: 502 }
      );
    }

    // Keep JWT inaccessible to frontend JavaScript.
    const response = NextResponse.json(data, {
      status: 200,
      headers: {
        "Cache-Control": "no-store, private",
      },
    });

    response.cookies.set(COOKIE_NAME, cookieValue, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge:
        Number(process.env.JWT_EXPIRATION_MINUTES || 30) * 60,
    });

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
