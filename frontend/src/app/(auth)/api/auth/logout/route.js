
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const COOKIE_NAME =
    process.env.AUTH_COOKIE_NAME || "medichannel_token";

const CSRF_COOKIE_NAME = "XSRF-TOKEN";

const BACKEND_URL = process.env.BACKEND_API_URL;

function getSetCookieHeaders(headers) {
    if (typeof headers.getSetCookie === "function") {
        return headers.getSetCookie();
    }

    const value = headers.get("set-cookie");
    return value ? [value] : [];
}

function extractCsrfCookie(headers) {
    for (const cookie of getSetCookieHeaders(headers)) {
        const match = cookie.match(
            /(?:^|,\s*)XSRF-TOKEN=([^;,\s]+)/
        );

        if (match) {
            return match[1];
        }
    }

    return null;
}

function clearAuthenticationCookies(response) {
    const secure = process.env.NODE_ENV === "production";

    response.cookies.set(COOKIE_NAME, "", {
        httpOnly: true,
        secure,
        sameSite: "lax",
        path: "/",
        maxAge: 0,
        expires: new Date(0),
    });

    response.cookies.set(CSRF_COOKIE_NAME, "", {
        httpOnly: false,
        secure,
        sameSite: "lax",
        path: "/",
        maxAge: 0,
        expires: new Date(0),
    });
}

function errorResponse(message, status) {
    return NextResponse.json(
        { message },
        {
            status,
            headers: {
                "Cache-Control": "no-store, private",
            },
        }
    );
}

export async function POST(request) {
    const cookieStore = await cookies();

    const token = cookieStore.get(COOKIE_NAME)?.value;

    let csrfToken =
        cookieStore.get(CSRF_COOKIE_NAME)?.value;

    if (!token) {
        const response = NextResponse.json(
            { message: "Already logged out" },
            {
                status: 200,
                headers: {
                    "Cache-Control": "no-store, private",
                },
            }
        );

        clearAuthenticationCookies(response);
        return response;
    }

    if (!BACKEND_URL) {
        return errorResponse(
            "Backend API URL is not configured",
            500
        );
    }

    const baseUrl = BACKEND_URL.replace(/\/+$/, "");

    try {
        // Obtain a CSRF token if the browser cookie is missing.
        if (!csrfToken) {
            const csrfResponse = await fetch(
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

            if (!csrfResponse.ok) {
                return errorResponse(
                    "Unable to initialize security token",
                    502
                );
            }

            csrfToken = extractCsrfCookie(
                csrfResponse.headers
            );

            if (!csrfToken) {
                return errorResponse(
                    "Backend did not provide a CSRF token",
                    502
                );
            }
        }

        // The frontend may omit the header.
        // Use the validated CSRF cookie as the fallback.
        const suppliedHeader =
            request.headers.get("x-xsrf-token");

        if (
            suppliedHeader &&
            suppliedHeader !== csrfToken
        ) {
            return errorResponse(
                "Invalid CSRF token",
                403
            );
        }

        // Send the JWT and CSRF cookies to Spring Boot.
        const backendResponse = await fetch(
            `${baseUrl}/api/auth/logout`,
            {
                method: "POST",
                headers: {
                    Accept: "application/json",
                    Cookie:
                        `${COOKIE_NAME}=${token}; ` +
                        `${CSRF_COOKIE_NAME}=${csrfToken}`,
                    "X-XSRF-TOKEN": csrfToken,
                },
                cache: "no-store",
                signal: AbortSignal.timeout(10000),
            }
        );

        if (!backendResponse.ok) {
            console.error(
                "Backend logout failed:",
                backendResponse.status
            );

            return errorResponse(
                "The server could not invalidate your session",
                502
            );
        }

        // Backend successfully invalidated the JWT version.
        const response = NextResponse.json(
            { message: "Logged out successfully" },
            {
                status: 200,
                headers: {
                    "Cache-Control": "no-store, private",
                },
            }
        );

        clearAuthenticationCookies(response);

        return response;

    } catch (error) {
        console.error("Logout error:", error);

        return errorResponse(
            "Unable to contact the authentication server",
            502
        );
    }
}
