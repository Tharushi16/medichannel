
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BACKEND_URL = process.env.BACKEND_API_URL;

function extractCsrfCookie(headers) {
    const cookies =
        typeof headers.getSetCookie === "function"
            ? headers.getSetCookie()
            : [headers.get("set-cookie") || ""];

    for (const cookie of cookies) {
        const match = cookie.match(
            /(?:^|,\s*)XSRF-TOKEN=([^;,\s]+)/
        );

        if (match) {
            return match[1];
        }
    }

    return null;
}

export async function GET() {
    if (!BACKEND_URL) {
        return NextResponse.json(
            { message: "Backend API URL is not configured" },
            { status: 500 }
        );
    }

    try {
        const baseUrl = BACKEND_URL.replace(/\/+$/, "");

        const backendResponse = await fetch(
            `${baseUrl}/api/auth/csrf`,
            {
                method: "GET",
                headers: {
                    Accept: "application/json",
                },
                cache: "no-store",
                signal: AbortSignal.timeout(10000),
            }
        );

        if (!backendResponse.ok) {
            return NextResponse.json(
                { message: "Unable to initialize CSRF protection" },
                { status: 502 }
            );
        }

        const csrfToken = extractCsrfCookie(
            backendResponse.headers
        );

        if (!csrfToken) {
            return NextResponse.json(
                { message: "CSRF token was not provided by backend" },
                { status: 502 }
            );
        }

        const response = NextResponse.json(
            { message: "Security token initialized" },
            {
                status: 200,
                headers: {
                    "Cache-Control": "no-store, private",
                },
            }
        );

        response.cookies.set("XSRF-TOKEN", csrfToken, {
            httpOnly: false,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
        });

        return response;

    } catch (error) {
        console.error("CSRF initialization error:", error);

        return NextResponse.json(
            { message: "Unable to initialize security token" },
            { status: 502 }
        );
    }
}
