import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

async function forward(request, context) {
  const backendUrl = process.env.BACKEND_API_URL;
  const cookieName = process.env.AUTH_COOKIE_NAME || "medichannel_token";

  if (!backendUrl) {
    return NextResponse.json(
      { message: "Backend API URL is not configured" },
      { status: 500 }
    );
  }

  const { path } = await context.params;
  const targetUrl = `${backendUrl}/api/${path.join("/")}${new URL(request.url).search}`;
  const token = (await cookies()).get(cookieName)?.value;
  const headers = new Headers();
  const contentType = request.headers.get("content-type");

  if (contentType) headers.set("Content-Type", contentType);
  if (token) headers.set("Cookie", `${cookieName}=${token}`);

  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  const response = await fetch(targetUrl, {
    method: request.method,
    headers,
    body: hasBody ? await request.text() : undefined,
    cache: "no-store"
  });

  const responseHeaders = new Headers();
  const responseContentType = response.headers.get("content-type");
  if (responseContentType) responseHeaders.set("Content-Type", responseContentType);

  return new NextResponse(await response.text(), {
    status: response.status,
    headers: responseHeaders
  });
}

export async function GET(request, context) {
  return forward(request, context);
}

export async function POST(request, context) {
  return forward(request, context);
}

export async function PUT(request, context) {
  return forward(request, context);
}

export async function PATCH(request, context) {
  return forward(request, context);
}

export async function DELETE(request, context) {
  return forward(request, context);
}
