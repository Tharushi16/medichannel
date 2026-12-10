
export class ApiError extends Error {
  constructor(message, status = 0, details = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

const SESSION_EXPIRED =
  "Your session has expired. Please sign in again.";

const API_BASE = "/api/backend";

export function userApiError(
  error,
  fallback = "We could not complete that request."
) {
  if (!error) return fallback;

  const raw = String(error.message || "");
  const status = error.status;

  if (/invalid email or password/i.test(raw)) {
    return "Your email or password is incorrect.";
  }

  if (status === 401) return SESSION_EXPIRED;

  if (status === 403) {
    return "You do not have permission to perform this action.";
  }

  if (status === 404) {
    return "The selected record could not be found.";
  }

  if (status === 409) {
    if (/paid|refund/i.test(raw)) {
      return "This appointment is already paid. Please contact the cashier.";
    }

    if (/three hours|at least three/i.test(raw)) {
      return "This appointment can only be cancelled at least three hours before the session starts.";
    }

    if (/room|doctor|booked|overlap|schedule/i.test(raw)) {
      return "The selected doctor or room is already booked.";
    }

    return "This change conflicts with the current record.";
  }

  if (status >= 500) {
    return "Something went wrong on the server. Please try again later.";
  }

  if (
    status === 0 ||
    error.name === "TypeError" ||
    error.name === "AbortError" ||
    error.name === "TimeoutError"
  ) {
    return "Unable to connect to MediChannel. Please check your connection.";
  }

  if (status === 400) {
    if (/decrypt|encrypted|ciphertext|stored data/i.test(raw)) {
      return "Some stored data could not be read. Please contact support.";
    }

    return "Please check the submitted information and try again.";
  }

  return raw || fallback;
}

async function readResponse(response) {
  if (response.status === 204 || response.status === 205) {
    return undefined;
  }

  const text = await response.text();

  if (!text) return undefined;

  const contentType =
    response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    try {
      return JSON.parse(text);
    } catch {
      throw new ApiError(
        "The server returned an invalid JSON response.",
        response.status
      );
    }
  }

  return text;
}

function getCookie(name) {
  if (typeof document === "undefined") {
    return null;
  }

  const prefix = `${name}=`;

  const cookie = document.cookie
    .split("; ")
    .find((item) => item.startsWith(prefix));

  if (!cookie) return null;

  const value = cookie.substring(prefix.length);

  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

async function initializeCsrfToken() {
  const response = await fetch(
    `${API_BASE}/auth/csrf`,
    {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
      headers: {
        Accept: "application/json",
      },
    }
  );

  if (!response.ok) {
    throw new ApiError(
      "Unable to initialize the security token.",
      response.status
    );
  }

  const token = getCookie("XSRF-TOKEN");

  if (!token) {
    throw new ApiError(
      "The security token cookie was not received.",
      0
    );
  }

  return token;
}

async function getCsrfToken() {
  const existingToken = getCookie("XSRF-TOKEN");

  if (existingToken) {
    return existingToken;
  }

  return initializeCsrfToken();
}

export async function apiFetch(path, init = {}) {
  if (typeof path !== "string" || !path.startsWith("/")) {
    throw new ApiError(
      "API path must start with /.",
      0
    );
  }

  const method = (init.method || "GET").toUpperCase();
  const headers = new Headers(init.headers);

  headers.set("Accept", "application/json");

  if (
    typeof init.body === "string" &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  const safeMethods = ["GET", "HEAD", "OPTIONS"];

  try {
    if (
      !safeMethods.includes(method) &&
      !headers.has("X-XSRF-TOKEN")
    ) {
      const csrfToken = await getCsrfToken();
      headers.set("X-XSRF-TOKEN", csrfToken);
    }

    const response = await fetch(
      `${API_BASE}${path}`,
      {
        ...init,
        method,
        headers,
        credentials: "same-origin",
        cache: "no-store",
      }
    );

    const data = await readResponse(response);

    if (!response.ok) {
      const errorMessage =
        data && typeof data === "object"
          ? data.message || data.error
          : typeof data === "string"
            ? data
            : null;

      const apiError = new ApiError(
        errorMessage ||
          `Request failed (${response.status})`,
        response.status,
        {
          ...(data && typeof data === "object" ? data : {}),
          path,
        }
      );

      if (process.env.NODE_ENV !== "production") {
        console.warn(
          `[MediChannel API] ${path} -> ${response.status}`,
          apiError.message
        );
      }

      throw apiError;
    }

    return data;
  } catch (error) {
    // Preserve cancellation so the calling component can ignore it.
    if (error?.name === "AbortError") {
      throw error;
    }

    if (error instanceof ApiError) {
      throw error;
    }

    const apiError = new ApiError(
      "Unable to connect to MediChannel.",
      0,
      { path }
    );

    if (process.env.NODE_ENV !== "production") {
      console.error("[MediChannel API]", path, error);
    }

    throw apiError;
  }
}
