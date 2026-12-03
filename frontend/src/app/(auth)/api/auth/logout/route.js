
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const COOKIE_NAME =
  process.env.AUTH_COOKIE_NAME || "medichannel_token";

export async function POST() {
  const backendUrl = process.env.BACKEND_API_URL;

  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  let backendLogoutSuccessful = false;

  try {
    if (backendUrl && token) {
      const baseUrl = backendUrl.replace(/\/+$/, "");

      const backendResponse = await fetch(
        `${baseUrl}/api/auth/logout`,
        {
          method: "POST",
          headers: {
            Cookie: `${COOKIE_NAME}=${token}`,
          },
          cache: "no-store",
          signal: AbortSignal.timeout(10000),
        }
      );

      backendLogoutSuccessful =
        backendResponse.ok || backendResponse.status === 204;

      if (!backendLogoutSuccessful) {
        console.error(
          "Backend logout returned:",
          backendResponse.status
        );
      }
    }
  } catch (error) {
    console.error("Backend logout error:", error);
  }

  // Always clear the browser's authentication cookie.
  const response = NextResponse.json(
    {
      message: "Logged out successfully",
      backendLogoutSuccessful,
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );

  response.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  });

  return response;
}
