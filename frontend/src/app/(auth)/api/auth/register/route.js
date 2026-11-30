import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request) {
  const backendUrl = process.env.BACKEND_API_URL;
  const cookieName = process.env.AUTH_COOKIE_NAME || "medichannel_token";

  if (!backendUrl) {
    return NextResponse.json(
      { message: "Backend API URL is not configured" },
      { status: 500 }
    );
  }

  try {
    const body = await request.json();
    const backendResponse = await fetch(`${backendUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store"
    });

    const data = await backendResponse.json().catch(() => ({}));
    if (!backendResponse.ok) {
      return NextResponse.json(
        { message: data.message || "Registration failed" },
        { status: backendResponse.status }
      );
    }

    // The browser talks to Next.js, so the authentication cookie must be
    // copied to the Next.js response instead of exposing the token to React.
    const setCookie = backendResponse.headers.get("set-cookie");
    const match = setCookie?.match(new RegExp(`(?:^|,\\s*)${cookieName}=([^;]*)`));
    if (!match) {
      return NextResponse.json(
        { message: "Authentication token was not received" },
        { status: 502 }
      );
    }

    const response = NextResponse.json(data, { status: backendResponse.status });
    response.cookies.set(cookieName, match[1], {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: Number(process.env.JWT_EXPIRATION_MINUTES || 30) * 60
    });

    return response;
  } catch {
    return NextResponse.json(
      { message: "Unable to process registration request" },
      { status: 500 }
    );
  }
}
