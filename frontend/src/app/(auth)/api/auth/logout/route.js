
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const COOKIE_NAME =
  process.env.AUTH_COOKIE_NAME || "medichannel_token";

const CSRF_COOKIE_NAME = "XSRF-TOKEN";

export async function POST(request) {
  const backendUrl = process.env.BACKEND_API_URL;
  const cookieStore = await cookies();

  const token = cookieStore.get(COOKIE_NAME)?.value;
  const csrfToken = cookieStore.get(CSRF_COOKIE_NAME)?.value;
  const csrfHeader = request.headers.get("x-xsrf-token");

  let status = 200;
  let message = "Logged out successfully";

  if (!csrfToken || !csrfHeader || csrfToken !== csrfHeader) {
    return NextResponse.json(
      { message: "Invalid or missing CSRF token" },
      { status: 403 }
    );
  }

  if (token && backendUrl) {
    try {
      const baseUrl = backendUrl.replace(/\/+$/, "");

      const backendResponse = await fetch(
        `${baseUrl}/api/auth/logout`,
        {
          method: "POST",
          headers: {
            Accept: "application/json",
            Cookie: `${COOKIE_NAME}=${token}; ${CSRF_COOKIE_NAME}=${csrfToken}`,
            "X-XSRF-TOKEN": csrfHeader,
          },
          cache: "no-store",
          signal: AbortSignal.timeout(10000),
        }
      );

      if (!backendResponse.ok) {
        status = 502;
        message = "The server could not invalidate your session";
      }
    } catch (error) {
      console.error("Backend logout error:", error);
      status = 502;
      message = "Unable to contact the authentication server";
    }
  } else if (token && !backendUrl) {
    status = 500;
    message = "Backend API URL is not configured";
  }

  const response = NextResponse.json(
    { message },
    {
      status,
      headers: {
        "Cache-Control": "no-store, private",
      },
    }
  );

  // Clear the browser's authentication cookie.
  response.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  });

  // Clear the CSRF cookie as well.
  response.cookies.set(CSRF_COOKIE_NAME, "", {
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  });

  return response;
}
