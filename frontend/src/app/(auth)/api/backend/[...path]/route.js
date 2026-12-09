
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const COOKIE_NAME =
  process.env.AUTH_COOKIE_NAME || "medichannel_token";

const FORWARDED_REQUEST_HEADERS = [
  "accept",
  "content-type",
  "authorization",
  "x-request-id",
  "x-xsrf-token",
];

const FORWARDED_RESPONSE_HEADERS = [
  "content-type",
  "content-disposition",
  "cache-control",
  "etag",
  "last-modified",
  "retry-after",
  "location",
  "x-request-id",
];

async function forwardRequest(request, context) {
  const backendUrl = process.env.BACKEND_API_URL;

  if (!backendUrl) {
    return NextResponse.json(
      { message: "Backend API URL is not configured" },
      { status: 500 }
    );
  }

  try {
    const params = await context.params;
    const path = params?.path;

    if (!Array.isArray(path) || path.length === 0) {
      return NextResponse.json(
        { message: "Invalid API endpoint" },
        { status: 400 }
      );
    }

    const safePath = path
      .map((segment) => encodeURIComponent(segment))
      .join("/");

    const baseUrl = backendUrl.replace(/\/+$/, "");
    const incomingUrl = new URL(request.url);

    const targetUrl =
      `${baseUrl}/api/${safePath}${incomingUrl.search}`;

    const headers = new Headers();

    for (const header of FORWARDED_REQUEST_HEADERS) {
      const value = request.headers.get(header);

      if (value) {
        headers.set(header, value);
      }
    }

    // Forward authentication and CSRF cookies to Spring Boot.
    const cookieStore = await cookies();
    const cookieValues = cookieStore.getAll();

    const forwardedCookies = cookieValues
      .filter((cookie) =>
        cookie.name === COOKIE_NAME ||
        cookie.name === "XSRF-TOKEN"
      )
      .map((cookie) => `${cookie.name}=${cookie.value}`);

    if (forwardedCookies.length > 0) {
      headers.set("Cookie", forwardedCookies.join("; "));
    }

    const hasBody = !["GET", "HEAD"].includes(request.method);

    const backendResponse = await fetch(targetUrl, {
      method: request.method,
      headers,
      body: hasBody
        ? await request.arrayBuffer()
        : undefined,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(20000),
    });

    const responseHeaders = new Headers();

    for (const header of FORWARDED_RESPONSE_HEADERS) {
      const value = backendResponse.headers.get(header);

      if (value) {
        responseHeaders.set(header, value);
      }
    }

    responseHeaders.set("Cache-Control", "no-store");

    // Preserve every Set-Cookie header returned by Spring Boot.
    // This is needed for the browser to receive XSRF-TOKEN.
    if (typeof backendResponse.headers.getSetCookie === "function") {
      for (const cookie of backendResponse.headers.getSetCookie()) {
        responseHeaders.append("Set-Cookie", cookie);
      }
    } else {
      const cookie = backendResponse.headers.get("set-cookie");

      if (cookie) {
        responseHeaders.append("Set-Cookie", cookie);
      }
    }

    const responseBody =
      request.method === "HEAD" ||
      backendResponse.status === 204 ||
      backendResponse.status === 304
        ? null
        : await backendResponse.arrayBuffer();

    return new NextResponse(responseBody, {
      status: backendResponse.status,
      headers: responseHeaders,
    });

  } catch (error) {
    console.error("MediChannel API proxy error:", error);

    const isTimeout = error.name === "TimeoutError";

    return NextResponse.json(
      {
        message: isTimeout
          ? "Backend request timed out"
          : "Unable to connect to the MediChannel backend",
      },
      {
        status: isTimeout ? 504 : 502,
      }
    );
  }
}

export async function GET(request, context) {
  return forwardRequest(request, context);
}

export async function POST(request, context) {
  return forwardRequest(request, context);
}

export async function PUT(request, context) {
  return forwardRequest(request, context);
}

export async function PATCH(request, context) {
  return forwardRequest(request, context);
}

export async function DELETE(request, context) {
  return forwardRequest(request, context);
}

export async function HEAD(request, context) {
  return forwardRequest(request, context);
}
