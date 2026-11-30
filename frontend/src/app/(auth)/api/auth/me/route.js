import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export const runtime = "nodejs";

export async function GET() {
  const backendUrl = process.env.BACKEND_API_URL;
  const cookieName = process.env.AUTH_COOKIE_NAME || "medichannel_token";
  const token = (await cookies()).get(cookieName)?.value;

  if (!backendUrl || !token) {
    return NextResponse.json({ message: "Authentication required" }, { status: 401 });
  }

  const backendResponse = await fetch(`${backendUrl}/api/auth/me`, {
    headers: { Cookie: `${cookieName}=${token}` },
    cache: "no-store"
  });

  const data = await backendResponse.json().catch(() => ({}));
  return NextResponse.json(data, { status: backendResponse.status });
}
