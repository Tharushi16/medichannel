
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_CACHE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, private",
  Pragma: "no-cache",
  Vary: "Cookie",
};

export async function GET() {
  const backendUrl = process.env.BACKEND_API_URL;
  const cookieName =
    process.env.AUTH_COOKIE_NAME || "medichannel_token";

  if (!backendUrl) {
    return NextResponse.json(
      { message: "Backend API URL is not configured" },
      {
        status: 500,
        headers: NO_CACHE_HEADERS,
      }
    );
  }

  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(cookieName)?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Authentication required" },
        {
          status: 401,
          headers: NO_CACHE_HEADERS,
        }
      );
    }

    const baseUrl = backendUrl.replace(/\/+$/, "");

    const backendResponse = await fetch(
      `${baseUrl}/api/auth/me`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          Cookie: `${cookieName}=${token}`,
        },
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      }
    );

    const data = await backendResponse.json().catch(() => null);

    if (!backendResponse.ok) {
      return NextResponse.json(
        {
          message:
            data?.message || "Your session is invalid or expired",
        },
        {
          status: backendResponse.status,
          headers: NO_CACHE_HEADERS,
        }
      );
    }

    if (
      !data ||
      typeof data !== "object" ||
      !data.id ||
      typeof data.role !== "string"
    ) {
      return NextResponse.json(
        { message: "Invalid user response from backend" },
        {
          status: 502,
          headers: NO_CACHE_HEADERS,
        }
      );
    }

    return NextResponse.json(data, {
      status: 200,
      headers: NO_CACHE_HEADERS,
    });
  } catch (error) {
    console.error("Auth session check error:", error);

    const isTimeout = error?.name === "TimeoutError";

    return NextResponse.json(
      {
        message: isTimeout
          ? "Authentication request timed out"
          : "Unable to connect to authentication server",
      },
      {
        status: isTimeout ? 504 : 502,
        headers: NO_CACHE_HEADERS,
      }
    );
  }
}
