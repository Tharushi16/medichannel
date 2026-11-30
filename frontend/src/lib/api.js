const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

export class ApiError extends Error {
  constructor(message, status = 0, details = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

// Convert transport/server failures into wording suitable for patients and
// staff. The raw backend message remains available for field-specific handling.
export function userApiError(error, fallback = "We could not complete that request.") {
  if (!error) return fallback;

  const raw = String(error.message || "");
  if (error.status === 401 || /invalid email or password/i.test(raw)) {
    return "Your email or password is incorrect.";
  }
  if (error.status === 403) return "You do not have permission to perform this action.";
  if (error.status === 404) return "The selected record could not be found.";
  if (error.status === 409) {
    if (/room|doctor|booked|overlap|schedule/i.test(raw)) {
      return "The selected doctor or room is already booked during that time.";
    }
    return "This change conflicts with the current record.";
  }
  if (error.status >= 500) return "Something went wrong on the server. Please try again later.";
  if (error.status === 0 || /failed to fetch|network/i.test(raw)) {
    return "Unable to connect to MediChannel. Please check your connection and try again.";
  }
  if (error.status === 400) return "Please check the highlighted fields and try again.";
  return raw || fallback;
}

export async function apiFetch(path, init = {}) {
  if (!API_BASE_URL) {
    throw new Error("NEXT_PUBLIC_API_BASE_URL is not configured");
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...init.headers
    }
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new ApiError(
      error.message || `Request failed (${response.status})`,
      response.status,
      error
    );
  }

  if (response.status === 204) {
    return undefined;
  }

  return response.json();
}

